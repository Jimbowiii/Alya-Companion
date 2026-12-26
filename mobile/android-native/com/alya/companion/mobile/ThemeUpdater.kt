package com.alya.companion.mobile

import android.app.Activity
import android.net.Uri
import android.provider.DocumentsContract as Docs
import app.tauri.plugin.JSObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.zip.ZipFile
import org.json.JSONObject
import org.xmlpull.v1.XmlPullParser

internal class ThemeUpdater(private val activity: Activity) {
    private val resolver = activity.contentResolver
    private val target = "ALYA_Theme.mod"
    private val legacy = "AlyArchetype.zip"
    private val archived = "AlyArchetype.backup.zip"
    private val names = listOf(target,legacy,archived)
    private val endpoint = "https://api.github.com/repos/Jimbowiii/AlyArchetype/releases/latest"

    private fun version(raw: String): String {
        val v = raw.trim().removePrefix("\uFEFF").trim().removePrefix("v").removePrefix("V")
        require(v.matches(Regex("""[0-9]+(\.[0-9]+)*""")) && v.split('.').map { it.toLong() }.any { it > 0 }) {
            "Version ALYA Theme invalide."
        }
        return v
    }

    private fun newer(a:String,b:String):Boolean {
        val x=a.split('.').map { it.toLong() }
        val y=b.split('.').map { it.toLong() }
        for (i in 0 until maxOf(x.size,y.size)) {
            val left=x.getOrNull(i) ?: 0L
            val right=y.getOrNull(i) ?: 0L
            if (left != right) return left > right
        }
        return false
    }

    private fun readVersion(file:File):String = ZipFile(file).use { zip ->
        val xml=zip.getEntry("info.xml") ?: error("info.xml absent à la racine.")
        require(xml.size in 1L..1048576L)
        val fallback=zip.getInputStream(xml).use { input ->
            val parser=android.util.Xml.newPullParser()
            parser.setInput(input,"UTF-8")
            check(parser.nextTag()==XmlPullParser.START_TAG && parser.name=="resource") { "info.xml invalide" }
            parser.getAttributeValue(null,"version")
        }
        val txt=zip.getEntry("version.txt")
        if (txt==null) version(fallback ?: error("Version introuvable."))
        else {
            require(txt.size in 1L..128L)
            version(zip.getInputStream(txt).bufferedReader().use { it.readText() })
        }
    }

    private fun <T> request(url:String, body:(HttpURLConnection)->T):T {
        require(url.startsWith("https://"))
        val conn=URL(url).openConnection() as HttpURLConnection
        try {
            conn.connectTimeout=15000
            conn.readTimeout=90000
            conn.setRequestProperty("User-Agent","ALYA-Companion-Android")
            conn.setRequestProperty("Accept-Encoding","identity")
            check(conn.responseCode == 200) { "GitHub indisponible (HTTP ${conn.responseCode})." }
            return body(conn)
        } finally { conn.disconnect() }
    }

    private fun documents(tree:Uri):Map<String,Uri> {
        val children=Docs.buildChildDocumentsUriUsingTree(tree,Docs.getTreeDocumentId(tree))
        val found=mutableMapOf<String,Uri>()
        resolver.query(children,arrayOf(Docs.Document.COLUMN_DISPLAY_NAME,Docs.Document.COLUMN_DOCUMENT_ID),null,null,null)?.use { c ->
            while(c.moveToNext()) {
                val key=names.find { it.equals(c.getString(0),true) } ?: continue
                check(key !in found) { "Plusieurs fichiers du même thème dans ce dossier." }
                found[key]=Docs.buildDocumentUriUsingTree(tree,c.getString(1))
            }
        } ?: error("Autorise à nouveau le dossier Mods.")
        return found
    }

    private fun copyLocal(uri:Uri,out:File) {
        val input=resolver.openInputStream(uri) ?: error("Lecture impossible.")
        input.use { src -> out.outputStream().use { src.copyTo(it,65536) } }
    }

    private fun digest(file:File):ByteArray {
        val md=MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf=ByteArray(65536)
            while(true) {
                val n=input.read(buf)
                if(n<0) break
                md.update(buf,0,n)
            }
        }
        return md.digest()
    }

    // Only switch after every previous file has a verified private copy.
    private fun install(tree:Uri, files:Map<String,Uri>,root:File,source:File,tag:String?) {
        val v=readVersion(source)
        check(tag==null || v==tag) { "Le fichier ne correspond pas au tag GitHub." }
        val backup=File(root,System.currentTimeMillis().toString())
        check(backup.mkdirs()) { "Impossible de préparer la sauvegarde." }
        val parent=Docs.buildDocumentUriUsingTree(tree,Docs.getTreeDocumentId(tree))
        val removed=mutableListOf<String>()
        var staged:Uri?=null
        try {
            for ((name,uri) in files) {
                val copy=File(backup,name)
                copyLocal(uri,copy)
                val old=readVersion(copy)
                if(tag!=null && name==(if(target in files) target else legacy))
                    check(!newer(old,v)) { "La version installée est plus récente." }
            }
            val temp=Docs.createDocument(resolver,parent,"application/octet-stream","alya-${System.nanoTime()}.tmp")
                ?: error("Création refusée dans ce dossier.")
            staged=temp
            val output=resolver.openOutputStream(temp,"w") ?: error("Écriture refusée.")
            output.use { dest -> source.inputStream().use { it.copyTo(dest,65536) } }
            val md=MessageDigest.getInstance("SHA-256")
            val input=resolver.openInputStream(temp) ?: error("Relecture impossible.")
            input.use { src ->
                val buf=ByteArray(65536)
                while(true) {
                    val n=src.read(buf)
                    if(n<0) break
                    md.update(buf,0,n)
                }
            }
            check(md.digest().contentEquals(digest(source))) { "Copie incomplète." }
            check(documents(tree)==files) { "Dossier modifié, réessaie." }
            if(files.isNotEmpty()) check(File(backup,"ready").createNewFile())
            for ((name,uri) in files) {
                check(Docs.deleteDocument(resolver,uri)) { "Remplacement refusé." }
                removed.add(name)
            }
            staged=Docs.renameDocument(resolver,temp,target) ?: error("Renommage refusé.")
            check(target in documents(tree)) { "Le dossier ne conserve pas le nom .mod." }
            staged=null
        } catch(e:Exception) {
            staged?.let { runCatching { Docs.deleteDocument(resolver,it) } }
            for(name in removed) {
                runCatching {
                    val uri=Docs.createDocument(resolver,parent,"application/octet-stream",name) ?: error("Restauration refusée")
                    val dest=resolver.openOutputStream(uri,"w") ?: error("Écriture refusée")
                    dest.use { out -> File(backup,name).inputStream().use { it.copyTo(out,65536) } }
                }.onFailure { error("Restauration automatique incomplète. Utilise Restaurer.") }
            }
            throw e
        } finally {
            if(removed.isEmpty()) backup.deleteRecursively()
        }
    }

    @Synchronized fun runAction(args:ThemeArgs):JSObject {
        val tree=if(args.treeUri.isBlank()) null else Uri.parse(args.treeUri)
        val key=MessageDigest.getInstance("SHA-256").digest(args.treeUri.toByteArray()).joinToString("") { "%02x".format(it) }
        val root=File(activity.noBackupFilesDir,"theme/$key")
        val scratch=File.createTempFile("alya-theme-",".tmp",activity.cacheDir)
        fun previous()=root.listFiles()?.filter { File(it,"ready").isFile }?.maxByOrNull { it.name }
            ?.let { dir -> names.map { File(dir,it) }.firstOrNull { it.isFile } }
        try {
            var files=tree?.let { documents(it) } ?: emptyMap()
            var remote:String?=null
            var warning:String?=null
            require(args.operation in listOf("check","install","restore"))
            if(args.operation=="restore") {
                val src=previous() ?: run {
                    copyLocal(files[archived] ?: error("Pas de sauvegarde."),scratch)
                    scratch
                }
                install(requireNotNull(tree),files,root,src,null)
            } else {
                val release=runCatching {
                    val json=request(endpoint) { c -> JSONObject(c.inputStream.bufferedReader().use { it.readText() }) }
                    val assets=json.getJSONArray("assets")
                    val asset=(0 until assets.length()).map { assets.getJSONObject(it) }
                        .firstOrNull { it.getString("name")==target } ?: error("ALYA_Theme.mod absent de la dernière publication.")
                    remote=version(json.getString("tag_name"))
                    asset
                }.getOrElse { e ->
                    if(args.operation=="install") throw e
                    warning=e.message ?: "GitHub indisponible."
                    null
                }
                if(args.operation=="install") {
                    requireNotNull(tree)
                    val asset=requireNotNull(release)
                    check(args.expected==remote) { "Nouvelle publication, vérifie à nouveau." }
                    request(asset.getString("browser_download_url")) { conn ->
                        conn.inputStream.use { src -> scratch.outputStream().use { src.copyTo(it,65536) } }
                    }
                    check(scratch.length()==asset.getLong("size")) { "Téléchargement incomplet." }
                    install(tree,files,root,scratch,requireNotNull(remote))
                }
            }
            files=tree?.let { documents(it) } ?: emptyMap()
            val local=(files[target] ?: files[legacy])?.let { copyLocal(it,scratch);readVersion(scratch) }
            val migration=legacy in files || archived in files
            val latest=remote
            return JSObject().apply {
                put("local",local ?: "")
                put("latest",latest ?: "")
                put("backup",previous()!=null || archived in files)
                put("migration",migration)
                put("warning",warning ?: "")
                put("newer",latest!=null && local!=null && newer(local,latest))
                put("update",latest!=null && local!=null && (newer(latest,local) || migration && !newer(local,latest)))
            }
        } finally { scratch.delete() }
    }
}
