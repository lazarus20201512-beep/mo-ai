package com.moai.app

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

/** Holds the conversation, the saved list and the request in flight. */
class ChatViewModel : ViewModel() {
    private val _messages = MutableStateFlow(listOf(ChatMessage("انا اسمي MO. AI\nFrom the developer MUHAMMED ESSAM", fromUser = false)))
    val messages: StateFlow<List<ChatMessage>> = _messages

    private val _chats = MutableStateFlow<List<ChatSummary>>(emptyList())
    val chats: StateFlow<List<ChatSummary>> = _chats

    private val _models = MutableStateFlow(listOf("flash-lite" to "Gemini Flash-Lite"))
    val models: StateFlow<List<Pair<String, String>>> = _models

    private val _model = MutableStateFlow("flash-lite")
    val model: StateFlow<String> = _model

    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy

    private val _chatId = MutableStateFlow<String?>(null)
    val chatId: StateFlow<String?> = _chatId

    init {
        Api.models { list -> if (list.isNotEmpty()) _models.value = list }
        refreshChats()
    }

    fun refreshChats() = Api.conversations { _chats.value = it }

    fun setModel(id: String) { _model.value = id }

    fun newChat() {
        _chatId.value = null
        _messages.value = listOf(ChatMessage("انا اسمي MO. AI\nFrom the developer MUHAMMED ESSAM", fromUser = false))
    }

    fun open(id: String) {
        _chatId.value = id
        Api.messages(id) { stored ->
            _messages.value = if (stored.isEmpty()) listOf(ChatMessage("محادثة فاضية", false))
            else stored
        }
    }

    fun send(text: String, imageBase64: String? = null, voiceBase64: String? = null) {
        if (text.isBlank() && imageBase64 == null && voiceBase64 == null) return
        _messages.value = _messages.value + ChatMessage(text.ifBlank { if (imageBase64 != null) "وصف الصورة دي" else "اسمع الرسالة دي ورد" }, fromUser = true, imageBase64 = imageBase64)
        _busy.value = true
        val pending = _chatId.value
        val start = {
            Api.ask(text, _chatId.value, _model.value, imageBase64, voiceBase64) { result ->
                _busy.value = false
                result.onSuccess { reply ->
                    if (reply.conversationId != null) _chatId.value = reply.conversationId
                    if (reply.text.isNotBlank()) _messages.value = _messages.value + ChatMessage(reply.text, fromUser = false)
                    reply.images.forEach { _messages.value = _messages.value + ChatMessage("", fromUser = false, imageBase64 = it) }
                    refreshChats()
                }.onFailure {
                    _messages.value = _messages.value + ChatMessage("مش قادر أوصل للسيرفر دلوقتي. جرب تاني.", fromUser = false)
                }
            }
        }
        if (pending == null) {
            Api.createConversation(_model.value) { id ->
                _chatId.value = id
                start()
            }
        } else start()
    }
}
