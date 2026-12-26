package com.moai.app

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.media.MediaRecorder
import android.os.Build
import android.os.Bundle
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import java.io.File
import kotlinx.coroutines.launch

private val Base = Color(0xFF0B0D10)
private val Layer = Color(0xFF11141A)
private val Layer2 = Color(0xFF171B23)
private val Line = Color(0xFF232936)
private val Ink = Color(0xFFE9ECF3)
private val Dim = Color(0xFF98A0B3)
private val Brand = Color(0xFF5B8CFF)
private val BrandSoft = Color(0xFF18233C)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Brand, background = Base, surface = Layer)) {
                App()
            }
        }
    }
}

/** The mark: an open ring with a bright core, drawn with the canvas. */
@Composable
private fun Mark(size: Int = 22) {
    Canvas(Modifier.size(size.dp)) {
        drawCircle(color = Brand, radius = this.size.minDimension * 0.38f, style = Stroke(width = this.size.minDimension * 0.14f))
        drawCircle(color = Color(0xFF9B6BFF), radius = this.size.minDimension * 0.12f)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun App(model: ChatViewModel = viewModel()) {
    val messages by model.messages.collectAsState()
    val chats by model.chats.collectAsState()
    val models by model.models.collectAsState()
    val current by model.model.collectAsState()
    val busy by model.busy.collectAsState()
    val drawer = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    var input by remember { mutableStateOf("") }
    var pendingImage by remember { mutableStateOf<String?>(null) }
    var showModels by remember { mutableStateOf(false) }
    val listState = rememberLazyListState()
    val context = LocalContext.current
    var recorder by remember { mutableStateOf<MediaRecorder?>(null) }
    var recording by remember { mutableStateOf(false) }

    LaunchedEffect(messages.size) { if (messages.isNotEmpty()) listState.animateScrollToItem(messages.size - 1) }

    val pickImage = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            val bytes = context.contentResolver.openInputStream(uri)?.use { Api.readAll(it) }
            if (bytes != null) pendingImage = Api.toBase64(bytes)
        }
    }
    val askMic = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (!granted) recording = false
    }

    fun stopRecording() {
        recorder?.let { media ->
            runCatching { media.stop() }
            media.release()
        }
        recorder = null
        recording = false
    }

    ModalNavigationDrawer(
        drawerState = drawer,
        drawerContent = {
            ModalDrawerSheet(drawerContainerColor = Layer) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Mark(20)
                    Spacer(Modifier.width(8.dp))
                    Column {
                        Text("MO.AI", color = Ink, fontWeight = FontWeight.SemiBold)
                        Text("From the developer MUHAMMED ESSAM", color = Color(0xFF6B7385), fontSize = 9.sp)
                    }
                }
                Button(
                    onClick = { model.newChat(); scope.launch { drawer.close() } },
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Brand),
                    shape = RoundedCornerShape(12.dp),
                ) { Icon(Icons.Filled.Add, null); Spacer(Modifier.width(6.dp)); Text("محادثة جديدة") }
                Spacer(Modifier.height(8.dp))
                LazyColumn(Modifier.weight(1f)) {
                    items(chats) { chat ->
                        Box(
                            Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 8.dp, vertical = 2.dp)
                                .background(Layer2.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                                .clickable {
                                    model.open(chat.id)
                                    scope.launch { drawer.close() }
                                }
                                .padding(10.dp),
                        ) {
                            Text(chat.title.ifBlank { "محادثة بدون عنوان" }, color = Dim, fontSize = 13.sp)
                        }
                    }
                }
            }
        },
    ) {
        Scaffold(
            containerColor = Base,
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Base),
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawer.open() } }) { Icon(Icons.Filled.Menu, "المحادثات", tint = Dim) }
                    },
                    title = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Mark(18)
                            Spacer(Modifier.width(8.dp))
                            Column {
                                Text("MO.AI", color = Ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                                Text("From the developer MUHAMMED ESSAM", color = Color(0xFF6B7385), fontSize = 9.sp)
                            }
                        }
                    },
                    actions = {
                        TextButton(onClick = { showModels = true }) {
                            Text(models.firstOrNull { it.first == current }?.second ?: current, color = Dim, fontSize = 11.sp)
                        }
                        DropdownMenu(expanded = showModels, onDismissRequest = { showModels = false }) {
                            models.forEach { (id, label) ->
                                DropdownMenuItem(text = { Text(label, color = if (id == current) Brand else Dim) }, onClick = {
                                    model.setModel(id)
                                    showModels = false
                                })
                            }
                        }
                    },
                )
            },
            bottomBar = {
                Column(Modifier.background(Base).padding(8.dp).imePadding()) {
                    if (pendingImage != null) Text("صورة جاهزة للإرسال", color = Dim, fontSize = 10.sp, modifier = Modifier.padding(start = 8.dp, bottom = 4.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = { pickImage.launch("image/*") }) { Icon(Icons.Filled.AttachFile, "إرفاق", tint = Dim) }
                        IconButton(onClick = {
                            if (recording) {
                                stopRecording()
                            } else {
                                val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                                if (granted) {
                                    val file = File(context.cacheDir, "voice.m4a")
                                    val media = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(context) else @Suppress("DEPRECATION") MediaRecorder()
                                    media.setAudioSource(MediaRecorder.AudioSource.MIC)
                                    media.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                                    media.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                                    media.setOutputFile(file.absolutePath)
                                    media.prepare()
                                    media.start()
                                    recorder = media
                                    recording = true
                                } else askMic.launch(Manifest.permission.RECORD_AUDIO)
                            }
                        }) { Icon(Icons.Filled.Mic, "تسجيل", tint = if (recording) Color(0xFFFF6B6B) else Dim) }
                        OutlinedTextField(
                            value = input,
                            onValueChange = { input = it },
                            modifier = Modifier.weight(1f),
                            placeholder = { Text("اكتب رسالتك…", color = Color(0xFF6B7385)) },
                            shape = RoundedCornerShape(22.dp),
                            maxLines = 4,
                            colors = OutlinedTextFieldDefaults.colors(focusedTextColor = Ink, unfocusedTextColor = Ink, focusedBorderColor = Brand, unfocusedBorderColor = Line),
                        )
                        Spacer(Modifier.width(6.dp))
                        FilledIconButton(
                            onClick = {
                                if (recording) {
                                    stopRecording()
                                    val bytes = runCatching { File(context.cacheDir, "voice.m4a").readBytes() }.getOrNull()
                                    if (bytes != null) model.send(input.trim(), voiceBase64 = Api.toBase64(bytes))
                                } else {
                                    model.send(input.trim(), imageBase64 = pendingImage)
                                    pendingImage = null
                                }
                                input = ""
                            },
                            enabled = !busy && (input.isNotBlank() || pendingImage != null || recording),
                            colors = IconButtonDefaults.filledIconButtonColors(containerColor = Brand),
                        ) { Icon(Icons.Filled.Send, "إرسال", tint = Color.White) }
                    }
                }
            },
        ) { padding ->
            LazyColumn(
                state = listState,
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
            ) {
                items(messages) { message -> Bubble(message) }
                if (busy) item { Text("بيفكر…", color = Dim, fontSize = 11.sp, modifier = Modifier.padding(8.dp)) }
            }
        }
    }
}

@Composable
private fun Bubble(message: ChatMessage) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 3.dp),
        horizontalArrangement = if (message.fromUser) Arrangement.End else Arrangement.Start,
    ) {
        if (!message.fromUser) {
            Box(Modifier.size(26.dp).background(Layer2, CircleShape), contentAlignment = Alignment.Center) { Mark(14) }
            Spacer(Modifier.width(6.dp))
        }
        Column(
            Modifier
                .widthIn(max = 300.dp)
                .background(if (message.fromUser) BrandSoft else Layer, RoundedCornerShape(16.dp))
                .padding(11.dp),
        ) {
            message.imageBase64?.let { encoded ->
                val bitmap = remember(encoded) {
                    runCatching {
                        val bytes = Base64.decode(encoded, Base64.DEFAULT)
                        BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                    }.getOrNull()
                }
                if (bitmap != null) Image(bitmap.asImageBitmap(), null, Modifier.fillMaxWidth().padding(bottom = 6.dp))
            }
            if (message.text.isNotBlank()) Text(message.text, color = Ink, fontSize = 14.sp, lineHeight = 22.sp)
        }
    }
}
