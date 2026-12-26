package com.alya.companion.mobile

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.BufferedInputStream
import java.net.HttpURLConnection
import java.net.URL

@InvokeArg class ThemeArgs { lateinit var treeUri: String; lateinit var operation: String; lateinit var expected: String }
@InvokeArg class TreeArgs { lateinit var treeUri: String }
@InvokeArg class CopyArgs { lateinit var treeUri: String; lateinit var sourceUri: String; lateinit var fallbackFileName: String }
@InvokeArg class DownloadArgs { lateinit var treeUri: String; lateinit var url: String; lateinit var fallbackFileName: String }
@InvokeArg class AssetArgs { lateinit var treeUri: String; lateinit var assetName: String; lateinit var fileName: String }

@TauriPlugin
class ModFolderPlugin(private val activity: Activity): Plugin(activity) {
  private val updater = ThemeUpdater(activity)
  @Command fun theme(invoke: Invoke) {
    val args = invoke.parseArgs(ThemeArgs::class.java)
    Thread {
      runCatching { updater.runAction(args) }.onSuccess { invoke.resolve(it) }
        .onFailure { invoke.reject(it.message ?: "Erreur ALYA Theme") }
    }.start()
  }

  @Command fun pickFolder(invoke: Invoke) {
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or Intent.FLAG_GRANT_PREFIX_URI_PERMISSION)
    }
    startActivityForResult(invoke, intent, "folderPicked")
  }

  @ActivityCallback private fun folderPicked(invoke: Invoke, result: ActivityResult) {
    val uri = result.data?.data
    if (result.resultCode != Activity.RESULT_OK || uri == null) { invoke.reject("Sélection annulée."); return }
    val flags = result.data?.flags?.and(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) ?: (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
    if (flags and Intent.FLAG_GRANT_WRITE_URI_PERMISSION == 0) { invoke.reject("Dossier en lecture seule."); return }
    runCatching { activity.contentResolver.takePersistableUriPermission(uri, flags) }
      .onFailure { invoke.reject("Choisis un dossier local autorisé en écriture."); return }
    invoke.resolve(JSObject().apply { put("uri", uri.toString()) })
  }

  private fun rootDoc(tree: Uri): Uri = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
  private fun children(tree: Uri): Uri = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))

  private fun findChild(tree: Uri, name: String): Uri? {
    activity.contentResolver.query(children(tree), arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
      val idIndex = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
      val nameIndex = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
      while (cursor.moveToNext()) if (cursor.getString(nameIndex).equals(name, true)) return DocumentsContract.buildDocumentUriUsingTree(tree, cursor.getString(idIndex))
    }
    return null
  }

  private fun createNew(tree: Uri, fileName: String): Uri {
    check(findChild(tree, fileName) == null) { "Fichier déjà présent. Conserve-le ou déplace-le avant de réessayer." }
    val mime = if (fileName.lowercase().endsWith(".zip")) "application/zip" else "application/octet-stream"
    return DocumentsContract.createDocument(activity.contentResolver, rootDoc(tree), mime, fileName) ?: throw IllegalStateException("Impossible de créer $fileName dans le dossier choisi.")
  }

  private fun copyStream(tree: Uri, fileName: String, input: java.io.InputStream, expected: Long = -1): Long =
    input.buffered().use { source ->
      require(fileName == java.io.File(fileName).name && fileName.substringAfterLast('.').lowercase() in setOf("mod", "zip")) { "Choisis un fichier .mod ou .zip." }
      source.mark(4)
      check(source.read()==80 && source.read()==75 && source.read()==3 && source.read()==4) { "Archive non reconnue. Essaie le navigateur puis Importer." }
      source.reset()
      val target = createNew(tree, fileName)
      try {
        val output = activity.contentResolver.openOutputStream(target, "w") ?: error("Écriture refusée.")
        val bytes = output.use { source.copyTo(it, 65536) }
        check(bytes >= 22 && (expected < 0 || bytes == expected)) { "Téléchargement incomplet." }
        bytes
      } catch (e: Exception) {
        runCatching { DocumentsContract.deleteDocument(activity.contentResolver, target) }
        throw e
      }
    }

  @Command fun listFolder(invoke: Invoke) {
    val args = invoke.parseArgs(TreeArgs::class.java)
    runCatching {
      val names = mutableListOf<String>()
      val tree = Uri.parse(args.treeUri)
      activity.contentResolver.query(children(tree), arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
        val idx = cursor.getColumnIndex(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
        while (cursor.moveToNext()) names.add(cursor.getString(idx))
      } ?: error("Dossier inaccessible.")
      JSObject().apply { put("files", org.json.JSONArray(names)) }
    }.onSuccess { invoke.resolve(it) }.onFailure { invoke.reject(it.message ?: "Lecture dossier impossible") }
  }

  @Command fun copyToFolder(invoke: Invoke) {
    val args = invoke.parseArgs(CopyArgs::class.java)
    Thread {
      runCatching {
        val source = if (args.sourceUri.startsWith("/")) Uri.fromFile(java.io.File(args.sourceUri)) else Uri.parse(args.sourceUri)
        var name = args.fallbackFileName
        if (source.scheme == "content") activity.contentResolver.query(source, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c -> if (c.moveToFirst()) name = c.getString(0) ?: name }
        val input = activity.contentResolver.openInputStream(source) ?: error("Fichier source inaccessible")
        val bytes = copyStream(Uri.parse(args.treeUri), name, input)
        JSObject().apply { put("fileName", name); put("bytes", bytes) }
      }.onSuccess { invoke.resolve(it) }.onFailure { invoke.reject(it.message ?: "Import impossible") }
    }.start()
  }

  private fun htmlDecode(value: String) = value.replace("&amp;", "&").replace("&#39;", "'").replace("&quot;", "\"")

  private fun resolveUrl(raw: String): String {
    if (raw.contains("mega.nz/")) error("MEGA_BROWSER_REQUIRED")
    Regex("drive\\.google\\.com/file/d/([^/]+)").find(raw)?.groupValues?.get(1)?.let { return "https://drive.usercontent.google.com/download?id=$it&export=download&confirm=t" }
    if (!raw.contains("mediafire.com/")) return raw
    val connection = URL(raw).openConnection() as HttpURLConnection
    connection.instanceFollowRedirects = true; connection.connectTimeout = 20000; connection.readTimeout = 20000
    val html = try { connection.inputStream.bufferedReader().use { it.readText() }.replace(39.toChar(), 34.toChar()) } finally { connection.disconnect() }
    val patterns = listOf(
      Regex("href=\\\"([^\\\"]+)\\\"[^>]*id=\\\"downloadButton\\\"", RegexOption.IGNORE_CASE),
      Regex("id=\\\"downloadButton\\\"[^>]*href=\\\"([^\\\"]+)\\\"", RegexOption.IGNORE_CASE)
    )
    for (pattern in patterns) pattern.find(html)?.groupValues?.get(1)?.let { return htmlDecode(it) }
    error("Lien MediaFire direct introuvable")
  }

  @Command fun downloadToFolder(invoke: Invoke) {
    val args = invoke.parseArgs(DownloadArgs::class.java)
    Thread {
      runCatching {
        require(URL(args.url).protocol == "https" && URL(args.url).host in setOf("www.mediafire.com", "drive.google.com"))
        val direct = resolveUrl(args.url)
        require(URL(direct).protocol == "https" && (URL(direct).host.endsWith(".mediafire.com") || URL(direct).host == "drive.usercontent.google.com"))
        val connection = URL(direct).openConnection() as HttpURLConnection
        connection.instanceFollowRedirects = true; connection.connectTimeout = 30000; connection.readTimeout = 120000
        connection.setRequestProperty("User-Agent", "Mozilla/5.0 ALYA-Companion-Mobile")
        try {
        connection.setRequestProperty("Accept-Encoding","identity")
        connection.connect()
        if (connection.responseCode !in 200..299) error("Téléchargement HTTP ${connection.responseCode}")
        val name = args.fallbackFileName
        val bytes = copyStream(Uri.parse(args.treeUri), name, BufferedInputStream(connection.inputStream), connection.getHeaderField("Content-Length")?.toLongOrNull() ?: -1L)
        JSObject().apply { put("fileName", name); put("bytes", bytes) }
        } finally { connection.disconnect() }
      }.onSuccess { invoke.resolve(it) }.onFailure {
        if (it.message == "MEGA_BROWSER_REQUIRED") invoke.reject("MEGA_BROWSER_REQUIRED") else invoke.reject(it.message ?: "Téléchargement impossible")
      }
    }.start()
  }

  @Command fun installPackaged(invoke: Invoke) {
    val args = invoke.parseArgs(AssetArgs::class.java)
    Thread {
      runCatching {
        require(args.assetName in setOf("ALYA-No-Pokemon-Cries.mod", "ALYA-Shiny-Sound-Louder.mod"))
        val bytes = copyStream(Uri.parse(args.treeUri), args.fileName, activity.assets.open("alya-mods/${args.assetName}"))
        JSObject().apply { put("fileName", args.fileName); put("bytes", bytes) }
      }.onSuccess { invoke.resolve(it) }.onFailure { invoke.reject(it.message ?: "Installation du mod ALYA impossible") }
    }.start()
  }
}


