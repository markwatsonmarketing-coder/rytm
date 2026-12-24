package pl.rytm.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.core.app.NotificationCompat;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;

/** Rings the wake-up alarm until it is switched off or snoozed (at most 10 minutes). */
public class AlarmService extends Service {
    static final String ACTION_STOP = "pl.rytm.app.STOP";
    static final String ACTION_SNOOZE = "pl.rytm.app.SNOOZE";
    static final String SONG_FILE = "wake-song";
    private static final int NOTIFICATION_ID = 7001;
    private static final long SNOOZE_MS = 9 * 60_000L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private JSONObject current = new JSONObject();

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_STOP : intent.getAction();
        if (ACTION_SNOOZE.equals(action)) {
            snooze();
            finish();
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(action)) {
            finish();
            return START_NOT_STICKY;
        }
        try {
            current = new JSONObject(intent.getStringExtra(Alarms.EXTRA_ENTRY));
        } catch (JSONException | NullPointerException e) {
            current = new JSONObject();
        }
        showNotification();
        play();
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(this::finish, 10 * 60_000L);
        return START_NOT_STICKY;
    }

    private void showNotification() {
        Alarms.createRingChannel(this);
        String title = current.optString("title", "Budzik");
        String body = current.optString("body");
        PendingIntent screen = PendingIntent.getActivity(this, 1,
                new Intent(this, AlarmActivity.class)
                        .putExtra("title", title)
                        .putExtra("body", body)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new NotificationCompat.Builder(this, Alarms.RING_CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(title)
                .setContentText(body)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setContentIntent(screen)
                .setFullScreenIntent(screen, true)
                .addAction(0, "Drzemka 9 min", control(ACTION_SNOOZE, 2))
                .addAction(0, "Wyłącz", control(ACTION_STOP, 3))
                .build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private PendingIntent control(String action, int code) {
        return PendingIntent.getService(this, code,
                new Intent(this, AlarmService.class).setAction(action), PendingIntent.FLAG_IMMUTABLE);
    }

    private void play() {
        stopSound();
        float volume = (float) Math.max(0.1, Math.min(1.0, current.optDouble("volume", 1.0)));
        File song = new File(getFilesDir(), SONG_FILE);
        boolean useSong = "song".equals(current.optString("sound")) && song.exists();
        if (!useSong || !start(Uri.fromFile(song), volume)) {
            Uri ringtone = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM);
            if (ringtone == null) ringtone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            start(ringtone, volume);
        }
        if (current.optBoolean("vibrate", true)) {
            Vibrator vibrator = getSystemService(Vibrator.class);
            if (vibrator != null) {
                vibrator.vibrate(VibrationEffect.createWaveform(new long[]{0, 600, 600}, 0));
            }
        }
    }

    private boolean start(Uri uri, float volume) {
        MediaPlayer next = new MediaPlayer();
        try {
            next.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            next.setDataSource(this, uri);
            next.setLooping(true);
            next.setVolume(volume, volume);
            next.prepare();
            next.start();
            player = next;
            return true;
        } catch (Exception e) {
            next.release();
            return false;
        }
    }

    private void snooze() {
        try {
            JSONObject again = new JSONObject(current.toString());
            again.put("key", "drzemka:" + current.optString("key"));
            again.put("at", System.currentTimeMillis() + SNOOZE_MS);
            Alarms.schedule(this, again);
        } catch (JSONException ignored) {
            // Nothing to snooze.
        }
    }

    private void stopSound() {
        if (player != null) {
            player.release();
            player = null;
        }
        Vibrator vibrator = getSystemService(Vibrator.class);
        if (vibrator != null) vibrator.cancel();
    }

    private void finish() {
        handler.removeCallbacksAndMessages(null);
        stopSound();
        sendBroadcast(new Intent(AlarmActivity.ACTION_CLOSE).setPackage(getPackageName()));
        stopForeground(Service.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        stopSound();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
