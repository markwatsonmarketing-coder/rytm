package pl.rytm.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONException;
import org.json.JSONObject;

/** Runs when an alarm is due, and after a restart or a clock change. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Alarms.ACTION_FIRE.equals(intent.getAction())) {
            Alarms.scheduleAll(context);
            return;
        }
        String json = intent.getStringExtra(Alarms.EXTRA_ENTRY);
        if (json == null) return;
        try {
            JSONObject entry = new JSONObject(json);
            if (entry.optBoolean("wake")) {
                ContextCompat.startForegroundService(context,
                        new Intent(context, AlarmService.class).putExtra(Alarms.EXTRA_ENTRY, json));
            } else {
                remind(context, entry);
            }
            // Weekly entries get their next date; one-off entries are done.
            if (entry.optLong("at", 0) == 0) Alarms.schedule(context, entry);
        } catch (JSONException ignored) {
            // A damaged entry is skipped.
        }
    }

    private void remind(Context context, JSONObject entry) {
        String channel = Alarms.channel(context, entry.optString("sound", "notify"));
        PendingIntent open = PendingIntent.getActivity(context, 0,
                new Intent(context, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new NotificationCompat.Builder(context, channel)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(entry.optString("title", "Rytm"))
                .setContentText(entry.optString("body"))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setContentIntent(open)
                .setAutoCancel(true)
                .build();
        context.getSystemService(NotificationManager.class)
                .notify(entry.optString("key").hashCode(), notification);
    }
}
