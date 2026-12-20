import { AndroidProjectFile } from '../../types';

export const kotlinComposeUiFiles: AndroidProjectFile[] = [
  {
    path: 'app/src/main/java/com/yesmin/ai/ui/theme/Theme.kt',
    category: 'UI & Theme',
    language: 'kotlin',
    summary: 'Obsidian black, electric blue, and violet Jetpack Compose theme.',
    content: `package com.yesmin.ai.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Obsidian = Color(0xFF05070E)
val SurfaceDark = Color(0xFF0B1020)
val ElectricBlue = Color(0xFF3B82F6)
val SoftViolet = Color(0xFF8B5CF6)
val TextPrimary = Color(0xFFF1F5F9)
val TextMuted = Color(0xFF94A3B8)

private val YesminColorScheme = darkColorScheme(
    primary = ElectricBlue,
    secondary = SoftViolet,
    background = Obsidian,
    surface = SurfaceDark,
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = TextPrimary,
    onSurface = TextPrimary
)

@Composable
fun YesminTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = YesminColorScheme,
        content = content
    )
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/ui/components/YesminOrb.kt',
    category: 'UI & Theme',
    language: 'kotlin',
    summary: 'Animated JARVIS-inspired circular AI orb with glowing blue/violet rings, waveform, and center microphone button.',
    content: `package com.yesmin.ai.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import com.yesmin.ai.domain.AssistantStatus
import com.yesmin.ai.ui.theme.ElectricBlue
import com.yesmin.ai.ui.theme.SoftViolet

@Composable
fun YesminOrb(
    status: AssistantStatus,
    amplitude: Float,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val infinite = rememberInfiniteTransition(label = "orb")
    val spin by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(if (status == AssistantStatus.THINKING) 2400 else 10000, easing = LinearEasing)
        ),
        label = "spin"
    )
    val pulse by infinite.animateFloat(
        initialValue = 0.92f,
        targetValue = 1.08f,
        animationSpec = infiniteRepeatable(
            animation = tween(1600),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulse"
    )

    Box(
        modifier = modifier.size(220.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(220.dp)) {
            val radius = size.minDimension / 2f
            val center = Offset(size.width / 2f, size.height / 2f)
            val glowRadius = radius * (if (status == AssistantStatus.LISTENING) 0.95f + amplitude * 0.1f else pulse * 0.88f)

            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(ElectricBlue.copy(alpha = 0.28f), SoftViolet.copy(alpha = 0.14f), Color.Transparent),
                    center = center,
                    radius = glowRadius
                ),
                radius = glowRadius
            )

            drawArc(
                brush = Brush.sweepGradient(listOf(ElectricBlue, SoftViolet, Color.Transparent, ElectricBlue)),
                startAngle = spin,
                sweepAngle = 210f,
                useCenter = false,
                topLeft = Offset(center.x - radius * 0.82f, center.y - radius * 0.82f),
                size = Size(radius * 1.64f, radius * 1.64f),
                style = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round)
            )

            drawArc(
                brush = Brush.sweepGradient(listOf(SoftViolet, ElectricBlue, Color.Transparent, SoftViolet)),
                startAngle = -spin * 1.4f,
                sweepAngle = 160f,
                useCenter = false,
                topLeft = Offset(center.x - radius * 0.66f, center.y - radius * 0.66f),
                size = Size(radius * 1.32f, radius * 1.32f),
                style = Stroke(width = 2.5.dp.toPx(), cap = StrokeCap.Round)
            )
        }

        Box(
            modifier = Modifier
                .size(84.dp)
                .clip(CircleShape)
                .background(
                    Brush.linearGradient(listOf(ElectricBlue, SoftViolet))
                )
                .clickable { onClick() },
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = if (status == AssistantStatus.LISTENING || status == AssistantStatus.SPEAKING)
                    Icons.Rounded.Stop else Icons.Rounded.Mic,
                contentDescription = if (status == AssistantStatus.LISTENING) "Stop listening" else "Talk to YESMIN",
                tint = Color.White,
                modifier = Modifier.size(34.dp)
            )
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yesmin/ai/ui/YesminAppRoot.kt',
    category: 'UI & Theme',
    language: 'kotlin',
    summary: 'Complete Compose multi-tab interface: Assistant, Controls, Reminders, and Settings with confirmation dialogs.',
    content: `package com.yesmin.ai.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.yesmin.ai.domain.ActionType
import com.yesmin.ai.domain.AssistantStatus
import com.yesmin.ai.domain.LanguageMode
import com.yesmin.ai.domain.PendingAction
import com.yesmin.ai.security.PermissionHelper
import com.yesmin.ai.ui.components.YesminOrb
import com.yesmin.ai.ui.theme.Obsidian
import com.yesmin.ai.ui.theme.SurfaceDark
import com.yesmin.ai.ui.theme.TextMuted
import com.yesmin.ai.ui.theme.TextPrimary
import com.yesmin.ai.ui.viewmodel.YesminViewModel

@Composable
fun YesminAppRoot(
    viewModel: YesminViewModel,
    onRequestRuntimePermissions: (Array<String>, (Map<String, Boolean>) -> Unit) -> Unit,
    onRequestMicPermission: ((Boolean) -> Unit) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    val status by viewModel.status.collectAsState()
    val amplitude by viewModel.amplitude.collectAsState()
    val messages by viewModel.messages.collectAsState()
    val reminders by viewModel.reminders.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val telemetry by viewModel.telemetry.collectAsState()
    val banner by viewModel.statusBanner.collectAsState()
    val confirmAction by viewModel.confirmationAction.collectAsState()
    val context = LocalContext.current

    if (confirmAction != null) {
        val action = confirmAction!!
        AlertDialog(
            onDismissRequest = { viewModel.cancelPendingAction() },
            title = { Text("Confirm Action") },
            text = { Text("\${action.label}\\nTarget: \${action.target}\\n\${action.detail}") },
            confirmButton = {
                Button(onClick = { viewModel.confirmPendingAction() }) { Text("Confirm") }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.cancelPendingAction() }) { Text("Cancel") }
            }
        )
    }

    Scaffold(
        containerColor = Obsidian,
        bottomBar = {
            NavigationBar(containerColor = SurfaceDark) {
                listOf("Assistant", "Controls", "Reminders", "Settings").forEachIndexed { index, title ->
                    NavigationBarItem(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        icon = {},
                        label = { Text(title, fontSize = 12.sp) }
                    )
                }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp)
        ) {
            banner?.let {
                Text(
                    text = it,
                    color = TextPrimary,
                    fontSize = 13.sp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp)
                        .background(SurfaceDark, RoundedCornerShape(10.dp))
                        .padding(12.dp)
                )
            }

            when (selectedTab) {
                0 -> {
                    var prompt by remember { mutableStateOf("") }
                    Column(
                        modifier = Modifier.fillMaxSize(),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Spacer(Modifier.height(12.dp))
                        Text("YESMIN AI", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Text(status.name.lowercase().replaceFirstChar { it.uppercase() }, fontSize = 13.sp, color = TextMuted)

                        YesminOrb(
                            status = status,
                            amplitude = amplitude,
                            onClick = {
                                if (status == AssistantStatus.LISTENING || status == AssistantStatus.SPEAKING) {
                                    viewModel.stopAllVoice()
                                } else if (PermissionHelper.hasMicPermission(context)) {
                                    viewModel.startListening()
                                } else {
                                    onRequestMicPermission { granted ->
                                        if (granted) viewModel.startListening()
                                    }
                                }
                            }
                        )

                        LazyColumn(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxWidth()
                        ) {
                            items(messages) { msg ->
                                Text(
                                    text = "\${if (msg.role == "user") "You" else "YESMIN"}: \${msg.text}",
                                    color = if (msg.role == "user") TextPrimary else TextMuted,
                                    fontSize = 14.sp,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp)
                                        .background(SurfaceDark, RoundedCornerShape(10.dp))
                                        .padding(12.dp)
                                )
                            }
                        }

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedTextField(
                                value = prompt,
                                onValueChange = { prompt = it },
                                modifier = Modifier.weight(1f),
                                placeholder = { Text("Ask in Hindi, English, or Hinglish...") },
                                singleLine = true
                            )
                            Button(onClick = {
                                if (prompt.isNotBlank()) {
                                    viewModel.sendMessage(prompt)
                                    prompt = ""
                                }
                            }) { Text("Send") }
                        }
                    }
                }

                1 -> {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(vertical = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text("Device Controls", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Text(
                            "Battery: \${telemetry.batteryPercent}%  ·  Internet: \${if (telemetry.isOnline) "Online" else "Offline"}  ·  Volume: \${telemetry.volumePercent}%",
                            color = TextMuted,
                            fontSize = 13.sp
                        )
                        Button(onClick = {
                            viewModel.phoneControl.executeAction(PendingAction(ActionType.OPEN_YOUTUBE, "YouTube", "", "", false))
                        }) { Text("Open YouTube") }
                        Button(onClick = {
                            viewModel.phoneControl.executeAction(PendingAction(ActionType.TOGGLE_FLASHLIGHT, "Flashlight", "", "", false))
                            viewModel.refreshTelemetry()
                        }) { Text("Toggle Flashlight") }
                        Button(onClick = {
                            viewModel.phoneControl.executeAction(PendingAction(ActionType.OPEN_CAMERA, "Camera", "", "", false))
                        }) { Text("Open Camera") }
                        Button(onClick = {
                            viewModel.phoneControl.executeAction(PendingAction(ActionType.OPEN_WIFI_SETTINGS, "Wi-Fi Panel", "", "", false))
                        }) { Text("Open Wi-Fi Panel (Android 10+)") }
                        Button(onClick = { PermissionHelper.openNotificationAccessSettings(context) }) {
                            Text("Grant Notification Access")
                        }
                        Button(onClick = { PermissionHelper.openAccessibilitySettings(context) }) {
                            Text("Enable Accessibility Service")
                        }
                    }
                }

                2 -> {
                    var newTitle by remember { mutableStateOf("") }
                    Column(modifier = Modifier.fillMaxSize().padding(vertical = 16.dp)) {
                        Text("Reminders & Alarms", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = newTitle,
                                onValueChange = { newTitle = it },
                                modifier = Modifier.weight(1f),
                                placeholder = { Text("New reminder...") },
                                singleLine = true
                            )
                            Button(onClick = {
                                if (newTitle.isNotBlank()) {
                                    viewModel.addReminder(newTitle, "Today", "reminder")
                                    newTitle = ""
                                }
                            }) { Text("Add") }
                        }
                        Spacer(Modifier.height(12.dp))
                        LazyColumn {
                            items(reminders) { item ->
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Checkbox(checked = item.completed, onCheckedChange = { viewModel.toggleReminder(item) })
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(item.title, color = TextPrimary)
                                        Text(item.timeLabel, color = TextMuted, fontSize = 12.sp)
                                    }
                                    TextButton(onClick = { viewModel.deleteReminder(item) }) { Text("Delete") }
                                }
                            }
                        }
                    }
                }

                3 -> {
                    Column(
                        modifier = Modifier.fillMaxSize().padding(vertical = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text("Settings & Persona", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                        OutlinedTextField(
                            value = settings.userName,
                            onValueChange = { name -> viewModel.updateSettings { it.copy(userName = name) } },
                            label = { Text("Preferred name (optional)") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Remember chat history", color = TextPrimary)
                            Switch(checked = settings.memoryEnabled, onCheckedChange = { v -> viewModel.updateSettings { it.copy(memoryEnabled = v) } })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Speak replies aloud", color = TextPrimary)
                            Switch(checked = settings.autoSpeak, onCheckedChange = { v -> viewModel.updateSettings { it.copy(autoSpeak = v) } })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Wake phrase: Hey Yesmin", color = TextPrimary)
                            Switch(checked = settings.wakePhraseEnabled, onCheckedChange = { v -> viewModel.updateSettings { it.copy(wakePhraseEnabled = v) } })
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Text("Continuous voice mode", color = TextPrimary)
                            Switch(checked = settings.continuousVoice, onCheckedChange = { v -> viewModel.updateSettings { it.copy(continuousVoice = v) } })
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            LanguageMode.entries.forEach { mode ->
                                Button(onClick = { viewModel.updateSettings { it.copy(languageMode = mode) } }) {
                                    Text(mode.label, fontSize = 11.sp)
                                }
                            }
                        }
                        TextButton(onClick = { viewModel.clearHistory() }) {
                            Text("Clear saved conversation history")
                        }
                    }
                }
            }
        }
    }
}
`,
  },
];
