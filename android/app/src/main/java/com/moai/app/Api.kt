package com.moai.app

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

data class ChatMessage(val text: String, val fromUser: Boolean, val imageBase64: String? = null, val at: Long = System.currentTimeMillis())
data class ChatSummary(val id: String, val title: String, val model: String)
data class Reply(val text: String, val images: List<String>, val conversationId: String?)

/** All network calls to the MO.AI Worker. The app key comes from BuildConfig, never from the repo. */
object Api {
    private val pool = Executors.newFixedThreadPool(2)

    private fun request(path: String, body: JSONObject?, method: String): JSONObject {
        val connection = (URL(BuildConfig.BASE_URL + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 20_000
            readTimeout = 120_000
            setRequestProperty("x-app-key", BuildConfig.APP_KEY)
            if (body != null) {
                doOutput = true
                setRequestProperty("content-type", "application/json")
            }
        }
        if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray()) }
        val code = connection.responseCode
        val stream = if (code in 200..299) connection.inputStream else connection.errorStream
        val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
        if (code !in 200..299) error("HTTP $code")
        return JSONObject(text)
    }

    fun ask(
        message: String,
        conversationId: String?,
        model: String,
        imageBase64: String?,
        voiceBase64: String?,
        onDone: (Result<Reply>) -> Unit,
    ) {
        pool.execute {
            val result = runCatching {
                val body = JSONObject().apply {
                    put("message", message)
                    put("lang", "ar")
                    put("model", model)
                    if (conversationId != null) put("conversationId", conversationId)
                    if (imageBase64 != null) {
                        put("imageBase64", imageBase64)
                        put("imageMime", "image/jpeg")
                    }
                    if (voiceBase64 != null) put("voiceBase64", voiceBase64)
                }
                val json = request("/api/chat", body, "POST")
                val images = mutableListOf<String>()
                json.optJSONArray("images")?.let { array: JSONArray ->
                    for (index in 0 until array.length()) images.add(array.getJSONObject(index).optString("base64"))
                }
                Reply(json.optString("text"), images, json.optString("conversationId").ifEmpty { null })
            }
            onDone(result)
        }
    }

    fun conversations(onDone: (List<ChatSummary>) -> Unit) {
        pool.execute {
            val list = runCatching {
                val json = request("/api/conversations", null, "GET").optJSONArray("conversations") ?: JSONArray()
                (0 until json.length()).map {
                    val item = json.getJSONObject(it)
                    ChatSummary(item.optString("id"), item.optString("title"), item.optString("model", "flash-lite"))
                }
            }.getOrDefault(emptyList())
            onDone(list)
        }
    }

    fun createConversation(model: String, onDone: (String?) -> Unit) {
        pool.execute {
            val id = runCatching {
                request("/api/conversations", JSONObject().put("title", "").put("model", model), "POST")
                    .getJSONObject("conversation").optString("id")
            }.getOrNull()
            onDone(id)
        }
    }

    fun messages(id: String, onDone: (List<ChatMessage>) -> Unit) {
        pool.execute {
            val list = runCatching {
                val json = request("/api/conversations/$id", null, "GET").optJSONArray("messages") ?: JSONArray()
                (0 until json.length()).map {
                    val item = json.getJSONObject(it)
                    ChatMessage(item.optString("content"), item.optString("role") == "user", null, item.optLong("at"))
                }
            }.getOrDefault(emptyList())
            onDone(list)
        }
    }

    fun models(onDone: (List<Pair<String, String>>) -> Unit) {
        pool.execute {
            val list = runCatching {
                val json = request("/api/models", null, "GET").optJSONArray("models") ?: JSONArray()
                (0 until json.length()).map {
                    val item = json.getJSONObject(it)
                    item.optString("id") to item.optString("label")
                }
            }.getOrDefault(listOf("flash-lite" to "Gemini Flash-Lite"))
            onDone(list)
        }
    }

    /** Reads any file into base64 without loading it twice. */
    fun toBase64(bytes: ByteArray): String = android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)

    fun readAll(stream: java.io.InputStream): ByteArray {
        val out = ByteArrayOutputStream()
        val buffer = ByteArray(8192)
        while (true) {
            val read = stream.read(buffer)
            if (read <= 0) break
            out.write(buffer, 0, read)
        }
        return out.toByteArray()
    }
}
