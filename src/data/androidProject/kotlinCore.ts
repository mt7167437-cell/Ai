import { AndroidProjectFile } from '../../types';

export const kotlinCoreFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/yesmin/ai/YesminApplication.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Application class initializing the Room database singleton.',
    content: `package com.yesmin.ai

import android.app.Application
import com.yesmin.ai.data.local.YesminDatabase

class YesminApplication : Application() {
    val database: YesminDatabase by lazy {
        YesminDatabase.getInstance(this)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/MainActivity.kt',
    category: 'UI & Theme',
    language: 'kotlin',
    summary: 'Main Compose Activity hosting permissions launcher and YESMIN AI navigation.',
    content: `package com.yesmin.ai

import android.Manifest
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.viewmodel.compose.viewModel
import com.yesmin.ai.ui.YesminAppRoot
import com.yesmin.ai.ui.theme.YesminTheme
import com.yesmin.ai.ui.viewmodel.YesminViewModel

class MainActivity : ComponentActivity() {

    private var onPermissionResult: ((Map<String, Boolean>) -> Unit)? = null

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        onPermissionResult?.invoke(results)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            YesminTheme {
                val vm: YesminViewModel = viewModel()
                YesminAppRoot(
                    viewModel = vm,
                    onRequestRuntimePermissions = { permissions, callback ->
                        onPermissionResult = callback
                        permissionLauncher.launch(permissions)
                    },
                    onRequestMicPermission = { callback ->
                        onPermissionResult = { res ->
                            callback(res[Manifest.permission.RECORD_AUDIO] == true)
                        }
                        permissionLauncher.launch(arrayOf(Manifest.permission.RECORD_AUDIO))
                    }
                )
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/domain/Models.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Core Kotlin data models for assistant status, intents, device actions, and settings.',
    content: `package com.yesmin.ai.domain

enum class AssistantStatus {
    IDLE, LISTENING, THINKING, SPEAKING
}

enum class LanguageMode(val label: String, val tag: String) {
    AUTO("Auto", "en-IN"),
    ENGLISH("English", "en-IN"),
    HINDI("Hindi", "hi-IN"),
    HINGLISH("Hinglish", "en-IN")
}

enum class ActionType {
    NONE,
    OPEN_APP,
    OPEN_YOUTUBE,
    SEARCH_YOUTUBE,
    PLAY_MUSIC,
    OPEN_CAMERA,
    OPEN_SETTINGS,
    MAKE_CALL,
    SEND_SMS,
    SET_ALARM,
    SET_REMINDER,
    TOGGLE_FLASHLIGHT,
    ADJUST_VOLUME,
    CHECK_BATTERY,
    CHECK_INTERNET,
    OPEN_WIFI_SETTINGS,
    READ_NOTIFICATIONS,
    ACCESSIBILITY_ACTION
}

data class PendingAction(
    val type: ActionType,
    val label: String,
    val target: String,
    val detail: String,
    val requiresConfirmation: Boolean
)

data class GeminiReply(
    val reply: String,
    val language: String,
    val action: PendingAction?
)

data class ActionResult(
    val success: Boolean,
    val message: String
)

data class UserSettings(
    val userName: String = "",
    val languageMode: LanguageMode = LanguageMode.AUTO,
    val memoryEnabled: Boolean = true,
    val wakePhraseEnabled: Boolean = false,
    val continuousVoice: Boolean = false,
    val autoSpeak: Boolean = true,
    val playfulTone: Boolean = true
)

data class DeviceTelemetry(
    val batteryPercent: Int = -1,
    val isCharging: Boolean = false,
    val isOnline: Boolean = false,
    val flashlightOn: Boolean = false,
    val volumePercent: Int = 50
)
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/data/local/Entities.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Room database entities for conversation history and reminders.',
    content: `package com.yesmin.ai.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val role: String, // "user" or "assistant"
    val text: String,
    val language: String = "en",
    val actionSummary: String? = null,
    val timestamp: Long = System.currentTimeMillis()
)

@Entity(tableName = "reminders")
data class ReminderEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val timeLabel: String,
    val kind: String = "reminder", // "alarm" or "reminder"
    val completed: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/data/local/Daos.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Room DAOs exposing reactive Flows for chat messages and reminders.',
    content: `package com.yesmin.ai.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface MessageDao {
    @Query("SELECT * FROM messages ORDER BY timestamp ASC")
    fun observeAll(): Flow<List<MessageEntity>>

    @Query("SELECT * FROM messages ORDER BY timestamp DESC LIMIT :limit")
    suspend fun getRecent(limit: Int): List<MessageEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(message: MessageEntity): Long

    @Query("DELETE FROM messages")
    suspend fun clearAll()
}

@Dao
interface ReminderDao {
    @Query("SELECT * FROM reminders ORDER BY createdAt DESC")
    fun observeAll(): Flow<List<ReminderEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(reminder: ReminderEntity): Long

    @Update
    suspend fun update(reminder: ReminderEntity)

    @Delete
    suspend fun delete(reminder: ReminderEntity)
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/data/local/YesminDatabase.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Thread-safe Room database singleton.',
    content: `package com.yesmin.ai.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [MessageEntity::class, ReminderEntity::class],
    version = 1,
    exportSchema = false
)
abstract class YesminDatabase : RoomDatabase() {
    abstract fun messageDao(): MessageDao
    abstract fun reminderDao(): ReminderDao

    companion object {
        @Volatile
        private var INSTANCE: YesminDatabase? = null

        fun getInstance(context: Context): YesminDatabase {
            return INSTANCE ?: synchronized(this) {
                Room.databaseBuilder(
                    context.applicationContext,
                    YesminDatabase::class.java,
                    "yesmin_ai.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/data/remote/GeminiRepository.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'Real Gemini API repository with Hindi/English/Hinglish system prompt and structured JSON action parsing.',
    content: `package com.yesmin.ai.data.remote

import com.yesmin.ai.BuildConfig
import com.yesmin.ai.data.local.MessageEntity
import com.yesmin.ai.domain.ActionType
import com.yesmin.ai.domain.DeviceTelemetry
import com.yesmin.ai.domain.GeminiReply
import com.yesmin.ai.domain.LanguageMode
import com.yesmin.ai.domain.PendingAction
import com.yesmin.ai.domain.UserSettings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class GeminiRepository(
    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .build()
) {
    private val endpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

    suspend fun askYesmin(
        userMessage: String,
        history: List<MessageEntity>,
        settings: UserSettings,
        telemetry: DeviceTelemetry
    ): Result<GeminiReply> = withContext(Dispatchers.IO) {
        runCatching {
            val apiKey = BuildConfig.GEMINI_API_KEY
            if (apiKey.isBlank()) {
                error("GEMINI_API_KEY is missing in local.properties. Add it and re-sync Gradle.")
            }

            val contents = JSONArray().apply {
                if (settings.memoryEnabled) {
                    history.reversed().takeLast(10).forEach { msg ->
                        put(JSONObject().apply {
                            put("role", if (msg.role == "user") "user" else "model")
                            put("parts", JSONArray().put(JSONObject().put("text", msg.text)))
                        })
                    }
                }
                put(JSONObject().apply {
                    put("role", "user")
                    put("parts", JSONArray().put(JSONObject().put("text", userMessage)))
                })
            }

            val body = JSONObject().apply {
                put("system_instruction", JSONObject().apply {
                    put("parts", JSONArray().put(JSONObject().put("text", buildPrompt(settings, telemetry))))
                })
                put("contents", contents)
                put("generationConfig", JSONObject().apply {
                    put("responseMimeType", "application/json")
                })
            }

            val request = Request.Builder()
                .url("$endpoint?key=$apiKey")
                .post(body.toString().toRequestBody("application/json; charset=utf-8".toMediaType()))
                .build()

            client.newCall(request).execute().use { response ->
                val raw = response.body?.string().orEmpty()
                if (!response.isSuccessful) {
                    error("Gemini API error (\${response.code}): $raw")
                }
                parseReply(raw)
            }
        }
    }

    private fun buildPrompt(settings: UserSettings, telemetry: DeviceTelemetry): String {
        val nameClause = if (settings.userName.isNotBlank()) {
            "The user's preferred name is '\${settings.userName}'. Use it warmly on occasion."
        } else {
            "No preferred name is set. Never invent a name."
        }
        val langClause = when (settings.languageMode) {
            LanguageMode.HINDI -> "Reply in natural Hindi."
            LanguageMode.ENGLISH -> "Reply in natural English."
            LanguageMode.HINGLISH -> "Reply in natural Hinglish (Roman Hindi + English)."
            LanguageMode.AUTO -> "Match the user's language (Hindi, English, or Hinglish)."
        }
        val toneClause = if (settings.playfulTone) {
            "Be friendly, intelligent, polite, and slightly playful without pretending to be human."
        } else {
            "Be calm, helpful, polite, and concise."
        }

        return """
            You are YESMIN AI, a female JARVIS-inspired Android personal assistant.
            $toneClause
            $langClause
            $nameClause
            Never claim a phone action has already completed. Return ONLY valid JSON:
            {
              "reply": "natural response text",
              "language": "en|hi|hinglish",
              "action": {
                "type": "NONE|OPEN_APP|OPEN_YOUTUBE|SEARCH_YOUTUBE|PLAY_MUSIC|OPEN_CAMERA|OPEN_SETTINGS|MAKE_CALL|SEND_SMS|SET_ALARM|SET_REMINDER|TOGGLE_FLASHLIGHT|ADJUST_VOLUME|CHECK_BATTERY|CHECK_INTERNET|OPEN_WIFI_SETTINGS|READ_NOTIFICATIONS|ACCESSIBILITY_ACTION",
                "label": "short action title",
                "target": "app, phone number, query, or time",
                "detail": "message body or extra note",
                "requiresConfirmation": true
              }
            }
            Live telemetry: Battery=\${telemetry.batteryPercent}%, Charging=\${telemetry.isCharging}, Online=\${telemetry.isOnline}, Flashlight=\${telemetry.flashlightOn}, Volume=\${telemetry.volumePercent}%.
        """.trimIndent()
    }

    private fun parseReply(rawResponse: String): GeminiReply {
        val root = JSONObject(rawResponse)
        val text = root.getJSONArray("candidates")
            .getJSONObject(0)
            .getJSONObject("content")
            .getJSONArray("parts")
            .getJSONObject(0)
            .getString("text")

        val json = JSONObject(text.trim())
        val reply = json.optString("reply", "I heard you, let me help with that.")
        val lang = json.optString("language", "en")
        val actionObj = json.optJSONObject("action")

        val action = if (actionObj != null) {
            val typeStr = actionObj.optString("type", "NONE").uppercase()
            val type = runCatching { ActionType.valueOf(typeStr) }.getOrDefault(ActionType.NONE)
            if (type != ActionType.NONE) {
                PendingAction(
                    type = type,
                    label = actionObj.optString("label", type.name),
                    target = actionObj.optString("target", ""),
                    detail = actionObj.optString("detail", ""),
                    requiresConfirmation = actionObj.optBoolean(
                        "requiresConfirmation",
                        type in setOf(
                            ActionType.MAKE_CALL,
                            ActionType.SEND_SMS,
                            ActionType.READ_NOTIFICATIONS,
                            ActionType.ACCESSIBILITY_ACTION
                        )
                    )
                )
            } else null
        } else null

        return GeminiReply(reply = reply, language = lang, action = action)
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/voice/VoiceAssistantManager.kt',
    category: 'Voice & Controls',
    language: 'kotlin',
    summary: 'Real Android SpeechRecognizer + female Hindi/English TextToSpeech with wake phrase and continuous loop.',
    content: `package com.yesmin.ai.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import java.util.UUID

class VoiceAssistantManager(
    private val context: Context,
    private val onTranscript: (String, Boolean) -> Unit,
    private val onRmsChanged: (Float) -> Unit,
    private val onListeningChanged: (Boolean) -> Unit,
    private val onSpeakingChanged: (Boolean) -> Unit,
    private val onError: (String) -> Unit
) {
    private var speechRecognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var wakePhraseOnly = false
    private var activeLanguageTag = "en-IN"

    init {
        tts = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true
                selectPreferredFemaleVoice("en-IN")
            }
        }
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) = onSpeakingChanged(true)
            override fun onDone(utteranceId: String?) = onSpeakingChanged(false)
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) = onSpeakingChanged(false)
        })
    }

    fun startListening(languageTag: String = "en-IN", wakeMode: Boolean = false) {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            onError("Speech recognition service is not available on this device.")
            return
        }
        activeLanguageTag = languageTag
        wakePhraseOnly = wakeMode

        if (speechRecognizer == null) {
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                setRecognitionListener(listener)
            }
        }

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        }

        onListeningChanged(true)
        speechRecognizer?.startListening(intent)
    }

    fun stopListening() {
        speechRecognizer?.stopListening()
        speechRecognizer?.cancel()
        onListeningChanged(false)
        onRmsChanged(0f)
    }

    fun speak(text: String, languageCode: String = "en") {
        if (!ttsReady) return
        val localeTag = if (languageCode == "hi") "hi-IN" else "en-IN"
        selectPreferredFemaleVoice(localeTag)
        val cleanText = text.replace(Regex("\`\`\`[\\\\s\\\\S]*?\`\`\`"), "Code is displayed on screen.")
        tts?.speak(cleanText, TextToSpeech.QUEUE_FLUSH, null, UUID.randomUUID().toString())
    }

    fun stopSpeaking() {
        tts?.stop()
        onSpeakingChanged(false)
    }

    private fun selectPreferredFemaleVoice(localeTag: String) {
        val locale = Locale.forLanguageTag(localeTag)
        tts?.language = locale
        val voices = tts?.voices ?: return
        val femaleVoice = voices.firstOrNull { voice ->
            voice.locale.language == locale.language &&
                (voice.name.contains("female", ignoreCase = true) ||
                    voice.name.contains("hie", ignoreCase = true) ||
                    voice.name.contains("end", ignoreCase = true) ||
                    voice.name.contains("sfg", ignoreCase = true))
        } ?: voices.firstOrNull { it.locale.language == locale.language }
        femaleVoice?.let { tts?.voice = it }
        tts?.setPitch(1.06f)
        tts?.setSpeechRate(0.98f)
    }

    private val listener = object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) = onListeningChanged(true)
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {
            onRmsChanged(((rmsdB + 2f) / 12f).coerceIn(0f, 1f))
        }
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() = onListeningChanged(false)
        override fun onError(error: Int) {
            onListeningChanged(false)
            onRmsChanged(0f)
            if (error != SpeechRecognizer.ERROR_NO_MATCH && error != SpeechRecognizer.ERROR_CLIENT) {
                onError("Voice recognition stopped (code $error).")
            }
        }
        override fun onResults(results: Bundle?) {
            onListeningChanged(false)
            val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
            if (!text.isNullOrBlank()) {
                handleRecognized(text, isFinal = true)
            }
        }
        override fun onPartialResults(partialResults: Bundle?) {
            val text = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
            if (!text.isNullOrBlank()) {
                handleRecognized(text, isFinal = false)
            }
        }
        override fun onEvent(eventType: Int, params: Bundle?) {}
    }

    private fun handleRecognized(text: String, isFinal: Boolean) {
        if (wakePhraseOnly) {
            val normalized = text.lowercase()
            if (normalized.contains("hey yesmin") || normalized.contains("hello yesmin")) {
                val command = text.replace(Regex("(?i)(hey|hello)\\s+yesmin[,\\s]*"), "").trim()
                if (command.isNotBlank() && isFinal) {
                    wakePhraseOnly = false
                    onTranscript(command, true)
                }
            }
            return
        }
        onTranscript(text, isFinal)
    }

    fun release() {
        speechRecognizer?.destroy()
        speechRecognizer = null
        tts?.stop()
        tts?.shutdown()
        tts = null
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/control/PhoneControlManager.kt',
    category: 'Voice & Controls',
    language: 'kotlin',
    summary: 'Real Android API controller for apps, YouTube, music, camera, settings, calls, SMS, alarms, flashlight, volume, battery, connectivity, and Wi-Fi panel.',
    content: `package com.yesmin.ai.control

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.yesmin.ai.domain.ActionResult
import com.yesmin.ai.domain.ActionType
import com.yesmin.ai.domain.DeviceTelemetry
import com.yesmin.ai.domain.PendingAction
import com.yesmin.ai.services.YesminAccessibilityService
import com.yesmin.ai.services.YesminNotificationListener

class PhoneControlManager(private val context: Context) {

    private var flashlightEnabled = false

    fun readTelemetry(): DeviceTelemetry {
        val bm = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
        val pct = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        val charging = bm.isCharging

        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork
        val caps = cm.getNetworkCapabilities(network)
        val online = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true

        val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val current = am.getStreamVolume(AudioManager.STREAM_MUSIC)
        val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)

        return DeviceTelemetry(
            batteryPercent = pct,
            isCharging = charging,
            isOnline = online,
            flashlightOn = flashlightEnabled,
            volumePercent = (current * 100) / max
        )
    }

    fun executeAction(action: PendingAction): ActionResult = runCatching {
        when (action.type) {
            ActionType.OPEN_APP -> openAppByName(action.target)
            ActionType.OPEN_YOUTUBE -> openYouTube()
            ActionType.SEARCH_YOUTUBE -> searchYouTube(action.target)
            ActionType.PLAY_MUSIC -> playMusic(action.target)
            ActionType.OPEN_CAMERA -> openCamera()
            ActionType.OPEN_SETTINGS -> openSettings()
            ActionType.MAKE_CALL -> placeCall(action.target)
            ActionType.SEND_SMS -> composeSms(action.target, action.detail)
            ActionType.SET_ALARM -> setAlarm(action.target, action.detail)
            ActionType.SET_REMINDER -> ActionResult(true, "Reminder saved locally inside YESMIN AI.")
            ActionType.TOGGLE_FLASHLIGHT -> toggleFlashlight()
            ActionType.ADJUST_VOLUME -> adjustVolume(action.target)
            ActionType.CHECK_BATTERY -> {
                val t = readTelemetry()
                ActionResult(true, "Battery is at \${t.batteryPercent}%\${if (t.isCharging) " and charging" else ""}.")
            }
            ActionType.CHECK_INTERNET -> {
                val t = readTelemetry()
                ActionResult(true, if (t.isOnline) "Device is connected to the internet." else "No active internet connection.")
            }
            ActionType.OPEN_WIFI_SETTINGS -> openWifiPanel()
            ActionType.READ_NOTIFICATIONS -> readNotifications()
            ActionType.ACCESSIBILITY_ACTION -> performAccessibilityAction(action.target)
            ActionType.NONE -> ActionResult(false, "No device action requested.")
        }
    }.getOrElse { ex ->
        ActionResult(false, "Action could not be completed: \${ex.localizedMessage ?: "Unknown error"}")
    }

    private fun openAppByName(name: String): ActionResult {
        val pm = context.packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val match = pm.queryIntentActivities(intent, 0).firstOrNull {
            it.loadLabel(pm).toString().contains(name, ignoreCase = true)
        } ?: return ActionResult(false, "Could not find an installed app matching '$name'.")

        val launch = pm.getLaunchIntentForPackage(match.activityInfo.packageName)
            ?: return ActionResult(false, "Unable to launch '$name'.")
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(launch)
        return ActionResult(true, "Opened \${match.loadLabel(pm)}.")
    }

    private fun openYouTube(): ActionResult {
        val yt = context.packageManager.getLaunchIntentForPackage("com.google.android.youtube")
        val intent = yt ?: Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com"))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ActionResult(true, "Opened YouTube.")
    }

    private fun searchYouTube(query: String): ActionResult {
        val encoded = Uri.encode(query.ifBlank { "trending" })
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=$encoded")).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ActionResult(true, "Searching YouTube for '$query'.")
    }

    private fun playMusic(query: String): ActionResult {
        val intent = Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH).apply {
            putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*")
            putExtra("query", query)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return if (intent.resolveActivity(context.packageManager) != null) {
            context.startActivity(intent)
            ActionResult(true, "Started music search for '$query'.")
        } else {
            ActionResult(false, "No compatible music app found on this device.")
        }
    }

    private fun openCamera(): ActionResult {
        val intent = Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ActionResult(true, "Opened Camera.")
    }

    private fun openSettings(): ActionResult {
        val intent = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ActionResult(true, "Opened Android Settings.")
    }

    private fun placeCall(number: String): ActionResult {
        val clean = number.replace(Regex("[^+0-9]"), "")
        if (clean.isBlank()) return ActionResult(false, "No valid phone number provided.")
        val hasCallPerm = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
            PackageManager.PERMISSION_GRANTED
        val intent = if (hasCallPerm) {
            Intent(Intent.ACTION_CALL, Uri.parse("tel:$clean"))
        } else {
            Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clean"))
        }.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ActionResult(
            true,
            if (hasCallPerm) "Calling $clean." else "Opened dialer for $clean (grant Call permission for direct calling)."
        )
    }

    private fun composeSms(number: String, body: String): ActionResult {
        val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$number")).apply {
            putExtra("sms_body", body)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ActionResult(true, "Opened SMS composer. Please review and tap Send yourself.")
    }

    private fun setAlarm(timeText: String, label: String): ActionResult {
        val parts = Regex("(\\d{1,2}):(\\d{2})").find(timeText)
        val hour = parts?.groupValues?.get(1)?.toIntOrNull() ?: 7
        val minute = parts?.groupValues?.get(2)?.toIntOrNull() ?: 0
        val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
            putExtra(AlarmClock.EXTRA_HOUR, hour.coerceIn(0, 23))
            putExtra(AlarmClock.EXTRA_MINUTES, minute.coerceIn(0, 59))
            putExtra(AlarmClock.EXTRA_MESSAGE, label.ifBlank { "YESMIN AI Alarm" })
            putExtra(AlarmClock.EXTRA_SKIP_UI, false)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ActionResult(true, "Opened Clock to confirm alarm at \${hour.toString().padStart(2, '0')}:\${minute.toString().padStart(2, '0')}.")
    }

    private fun toggleFlashlight(): ActionResult {
        val cameraManager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
        val cameraId = cameraManager.cameraIdList.firstOrNull { id ->
            cameraManager.getCameraCharacteristics(id)
                .get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
        } ?: return ActionResult(false, "No flashlight hardware detected on this device.")

        flashlightEnabled = !flashlightEnabled
        cameraManager.setTorchMode(cameraId, flashlightEnabled)
        return ActionResult(true, if (flashlightEnabled) "Flashlight turned on." else "Flashlight turned off.")
    }

    private fun adjustVolume(directionOrPercent: String): ActionResult {
        val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val normalized = directionOrPercent.lowercase()
        val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        when {
            normalized.contains("up") || normalized.contains("raise") ->
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI)
            normalized.contains("down") || normalized.contains("lower") ->
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI)
            normalized.contains("mute") ->
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_MUTE, AudioManager.FLAG_SHOW_UI)
            else -> {
                val pct = Regex("(\\d{1,3})").find(normalized)?.groupValues?.get(1)?.toIntOrNull()
                if (pct != null) {
                    val target = ((pct.coerceIn(0, 100) / 100f) * max).toInt()
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, target, AudioManager.FLAG_SHOW_UI)
                }
            }
        }
        return ActionResult(true, "Volume control adjusted.")
    }

    private fun openWifiPanel(): ActionResult {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
        } else {
            Intent(Settings.ACTION_WIFI_SETTINGS)
        }.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ActionResult(true, "Opened Wi-Fi / Internet panel (Android 10+ requires manual toggle).")
    }

    private fun readNotifications(): ActionResult {
        if (!YesminNotificationListener.isEnabled(context)) {
            return ActionResult(false, "Notification access is disabled. Enable it in Settings to allow reading.")
        }
        val items = YesminNotificationListener.recentNotifications.take(5)
        return if (items.isEmpty()) {
            ActionResult(true, "No recent notifications captured.")
        } else {
            ActionResult(true, items.joinToString(" | "))
        }
    }

    private fun performAccessibilityAction(command: String): ActionResult {
        val service = YesminAccessibilityService.instance
            ?: return ActionResult(false, "Accessibility Service is disabled. Enable it explicitly in Settings.")
        val ok = service.performUserApprovedCommand(command)
        return ActionResult(ok, if (ok) "Performed accessibility action: $command." else "Unsupported accessibility command.")
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/services/YesminNotificationListener.kt',
    category: 'Services & Security',
    language: 'kotlin',
    summary: 'Explicit opt-in NotificationListenerService keeping only recent titles/snippets in memory.',
    content: `package com.yesmin.ai.services

import android.content.Context
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class YesminNotificationListener : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        val extras = sbn?.notification?.extras ?: return
        val title = extras.getString("android.title").orEmpty()
        val text = extras.getCharSequence("android.text")?.toString().orEmpty()
        if (title.isBlank() && text.isBlank()) return

        val entry = "$title: $text".trim(':').trim()
        synchronized(recentNotifications) {
            recentNotifications.add(0, entry)
            if (recentNotifications.size > 20) {
                recentNotifications.removeLast()
            }
        }
    }

    companion object {
        val recentNotifications = mutableListOf<String>()

        fun isEnabled(context: Context): Boolean {
            val flat = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
            return flat?.contains(context.packageName) == true
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/services/YesminAccessibilityService.kt',
    category: 'Services & Security',
    language: 'kotlin',
    summary: 'Transparent, user-controlled AccessibilityService supporting back, home, recents, and notification shade.',
    content: `package com.yesmin.ai.services

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent

class YesminAccessibilityService : AccessibilityService() {

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Deliberately passive: never scrapes screen contents silently.
    }

    override fun onInterrupt() {}

    override fun onDestroy() {
        if (instance === this) instance = null
        super.onDestroy()
    }

    fun performUserApprovedCommand(command: String): Boolean {
        return when (command.lowercase().trim()) {
            "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
            "recents" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
            "notifications" -> performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS)
            "quick_settings" -> performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS)
            else -> false
        }
    }

    companion object {
        @Volatile
        var instance: YesminAccessibilityService? = null
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/security/PermissionHelper.kt',
    category: 'Services & Security',
    language: 'kotlin',
    summary: 'Checks and opens Android system screens for runtime, Notification Listener, and Accessibility permissions.',
    content: `package com.yesmin.ai.security

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.yesmin.ai.services.YesminAccessibilityService
import com.yesmin.ai.services.YesminNotificationListener

object PermissionHelper {
    fun hasMicPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED

    fun hasCallPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
            PackageManager.PERMISSION_GRANTED

    fun hasNotificationAccess(context: Context): Boolean =
        YesminNotificationListener.isEnabled(context)

    fun hasAccessibilityAccess(): Boolean =
        YesminAccessibilityService.instance != null

    fun openNotificationAccessSettings(context: Context) {
        context.startActivity(
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }

    fun openAccessibilitySettings(context: Context) {
        context.startActivity(
            Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/ui/viewmodel/YesminViewModel.kt',
    category: 'AI & Data',
    language: 'kotlin',
    summary: 'MVVM ViewModel coordinating Room DB, Gemini API, VoiceAssistantManager, PhoneControlManager, and confirmation gates.',
    content: `package com.yesmin.ai.ui.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.yesmin.ai.YesminApplication
import com.yesmin.ai.control.PhoneControlManager
import com.yesmin.ai.data.local.MessageEntity
import com.yesmin.ai.data.local.ReminderEntity
import com.yesmin.ai.data.remote.GeminiRepository
import com.yesmin.ai.domain.ActionType
import com.yesmin.ai.domain.AssistantStatus
import com.yesmin.ai.domain.DeviceTelemetry
import com.yesmin.ai.domain.PendingAction
import com.yesmin.ai.domain.UserSettings
import com.yesmin.ai.voice.VoiceAssistantManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class YesminViewModel(application: Application) : AndroidViewModel(application) {

    private val db = (application as YesminApplication).database
    private val gemini = GeminiRepository()
    val phoneControl = PhoneControlManager(application)

    val messages: StateFlow<List<MessageEntity>> = db.messageDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val reminders: StateFlow<List<ReminderEntity>> = db.reminderDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _status = MutableStateFlow(AssistantStatus.IDLE)
    val status: StateFlow<AssistantStatus> = _status.asStateFlow()

    private val _amplitude = MutableStateFlow(0f)
    val amplitude: StateFlow<Float> = _amplitude.asStateFlow()

    private val _settings = MutableStateFlow(UserSettings())
    val settings: StateFlow<UserSettings> = _settings.asStateFlow()

    private val _telemetry = MutableStateFlow(phoneControl.readTelemetry())
    val telemetry: StateFlow<DeviceTelemetry> = _telemetry.asStateFlow()

    private val _confirmationAction = MutableStateFlow<PendingAction?>(null)
    val confirmationAction: StateFlow<PendingAction?> = _confirmationAction.asStateFlow()

    private val _statusBanner = MutableStateFlow<String?>(null)
    val statusBanner: StateFlow<String?> = _statusBanner.asStateFlow()

    private val voiceManager = VoiceAssistantManager(
        context = application,
        onTranscript = { text, isFinal ->
            if (isFinal) sendMessage(text)
        },
        onRmsChanged = { _amplitude.value = it },
        onListeningChanged = { listening ->
            if (listening) _status.value = AssistantStatus.LISTENING
            else if (_status.value == AssistantStatus.LISTENING) _status.value = AssistantStatus.IDLE
        },
        onSpeakingChanged = { speaking ->
            _status.value = if (speaking) AssistantStatus.SPEAKING else AssistantStatus.IDLE
            if (!speaking && _settings.value.continuousVoice) {
                startListening()
            }
        },
        onError = { msg -> _statusBanner.value = msg }
    )

    fun refreshTelemetry() {
        _telemetry.value = phoneControl.readTelemetry()
    }

    fun startListening() {
        voiceManager.stopSpeaking()
        voiceManager.startListening(
            languageTag = _settings.value.languageMode.tag,
            wakeMode = _settings.value.wakePhraseEnabled
        )
    }

    fun stopAllVoice() {
        voiceManager.stopListening()
        voiceManager.stopSpeaking()
        _status.value = AssistantStatus.IDLE
    }

    fun sendMessage(text: String) {
        val clean = text.trim()
        if (clean.isBlank()) return
        _statusBanner.value = null
        refreshTelemetry()

        viewModelScope.launch {
            if (_settings.value.memoryEnabled) {
                db.messageDao().insert(MessageEntity(role = "user", text = clean))
            }
            _status.value = AssistantStatus.THINKING

            val recent = if (_settings.value.memoryEnabled) db.messageDao().getRecent(10) else emptyList()
            val result = gemini.askYesmin(clean, recent, _settings.value, _telemetry.value)

            result.onSuccess { reply ->
                val action = reply.action
                if (action != null && action.requiresConfirmation) {
                    _confirmationAction.value = action
                } else if (action != null) {
                    val outcome = phoneControl.executeAction(action)
                    _statusBanner.value = outcome.message
                    if (action.type == ActionType.SET_REMINDER) {
                        addReminder(action.target.ifBlank { clean }, action.detail.ifBlank { "Today" }, "reminder")
                    }
                    refreshTelemetry()
                }

                db.messageDao().insert(
                    MessageEntity(
                        role = "assistant",
                        text = reply.reply,
                        language = reply.language,
                        actionSummary = action?.label
                    )
                )

                _status.value = AssistantStatus.IDLE
                if (_settings.value.autoSpeak) {
                    voiceManager.speak(reply.reply, reply.language)
                }
            }.onFailure { err ->
                _status.value = AssistantStatus.IDLE
                _statusBanner.value = err.message ?: "Unable to reach Gemini API."
            }
        }
    }

    fun confirmPendingAction() {
        val action = _confirmationAction.value ?: return
        _confirmationAction.value = null
        val result = phoneControl.executeAction(action)
        _statusBanner.value = result.message
        refreshTelemetry()
    }

    fun cancelPendingAction() {
        _confirmationAction.value = null
        _statusBanner.value = "Action cancelled by user."
    }

    fun updateSettings(transform: (UserSettings) -> UserSettings) {
        _settings.value = transform(_settings.value)
    }

    fun clearHistory() {
        viewModelScope.launch { db.messageDao().clearAll() }
    }

    fun addReminder(title: String, timeLabel: String, kind: String) {
        viewModelScope.launch {
            db.reminderDao().insert(ReminderEntity(title = title, timeLabel = timeLabel, kind = kind))
        }
    }

    fun toggleReminder(item: ReminderEntity) {
        viewModelScope.launch {
            db.reminderDao().update(item.copy(completed = !item.completed))
        }
    }

    fun deleteReminder(item: ReminderEntity) {
        viewModelScope.launch {
            db.reminderDao().delete(item)
        }
    }

    override fun onCleared() {
        voiceManager.release()
        super.onCleared()
    }
}
`,
  },
];
