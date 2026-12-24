package pl.rytm.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Calendar;

/** Keeps the list of alarms and hands each one to the Android AlarmManager. */
final class Alarms {
    static final String ACTION_FIRE = "pl.rytm.app.FIRE";
    static final String EXTRA_ENTRY = "entry";
    static final String RING_CHANNEL = "budzik";
    private static final String PREFS = "rytm_alarms";
    private static final String LIST = "list";

    private Alarms() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONArray load(Context c) {
        try {
            return new JSONArray(prefs(c).getString(LIST, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** Replaces everything that was scheduled before. */
    static void replace(Context c, JSONArray next) {
        JSONArray old = load(c);
        for (int i = 0; i < old.length(); i++) {
            JSONObject entry = old.optJSONObject(i);
            // An alarm that is due this very moment must still be delivered.
            if (entry != null && !isDueNow(entry)) cancel(c, entry.optString("key"));
        }
        prefs(c).edit().putString(LIST, next.toString()).apply();
        for (int i = 0; i < next.length(); i++) {
            JSONObject entry = next.optJSONObject(i);
            if (entry != null && !(isDueNow(entry) && contains(old, entry))) schedule(c, entry);
        }
    }

    private static boolean isDueNow(JSONObject entry) {
        long at = entry.optLong("at", 0);
        if (at > 0) return Math.abs(System.currentTimeMillis() - at) < 60_000;
        Calendar now = Calendar.getInstance();
        return now.get(Calendar.HOUR_OF_DAY) == entry.optInt("hour", -1)
                && now.get(Calendar.MINUTE) == entry.optInt("minute", -1);
    }

    private static boolean contains(JSONArray list, JSONObject entry) {
        for (int i = 0; i < list.length(); i++) {
            JSONObject other = list.optJSONObject(i);
            if (other != null && other.optString("key").equals(entry.optString("key"))) return true;
        }
        return false;
    }

    static void scheduleAll(Context c) {
        JSONArray list = load(c);
        for (int i = 0; i < list.length(); i++) {
            JSONObject entry = list.optJSONObject(i);
            if (entry != null) schedule(c, entry);
        }
    }

    /** Next moment (ms) for this entry, or -1 when it will not fire again. */
    static long nextTime(JSONObject entry) {
        long now = System.currentTimeMillis();
        long at = entry.optLong("at", 0);
        if (at > 0) return at > now ? at : -1;
        JSONArray days = entry.optJSONArray("days");
        if (days == null || days.length() == 0) return -1;
        for (int offset = 0; offset <= 7; offset++) {
            Calendar cal = Calendar.getInstance();
            cal.add(Calendar.DAY_OF_YEAR, offset);
            cal.set(Calendar.HOUR_OF_DAY, entry.optInt("hour"));
            cal.set(Calendar.MINUTE, entry.optInt("minute"));
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            // ISO weekday: 1 = Monday ... 7 = Sunday
            int iso = (cal.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1;
            if (cal.getTimeInMillis() <= now + 1000) continue;
            for (int d = 0; d < days.length(); d++) {
                if (days.optInt(d) == iso) return cal.getTimeInMillis();
            }
        }
        return -1;
    }

    private static PendingIntent pending(Context c, String key, String json) {
        Intent intent = new Intent(c, AlarmReceiver.class)
                .setAction(ACTION_FIRE)
                .setData(Uri.parse("rytm://alarm/" + Uri.encode(key)));
        if (json != null) intent.putExtra(EXTRA_ENTRY, json);
        return PendingIntent.getBroadcast(c, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean canScheduleExact(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
    }

    static void schedule(Context c, JSONObject entry) {
        long when = nextTime(entry);
        if (when < 0) return;
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent fire = pending(c, entry.optString("key"), entry.toString());
        if (!canScheduleExact(c)) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, fire);
            return;
        }
        if (entry.optBoolean("wake")) {
            PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
                    PendingIntent.FLAG_IMMUTABLE);
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(when, open), fire);
        } else {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, fire);
        }
    }

    private static void cancel(Context c, String key) {
        c.getSystemService(AlarmManager.class).cancel(pending(c, key, null));
    }

    /** Creates the notification channel for a sound and returns its id. */
    static String channel(Context c, String sound) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        String id = "przypomnienie_" + sound;
        if (nm.getNotificationChannel(id) != null) return id;
        int res = sound.startsWith("laugh_")
                ? c.getResources().getIdentifier(sound, "raw", c.getPackageName())
                : 0;
        Uri uri = res != 0
                ? Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + c.getPackageName() + "/raw/" + sound)
                : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        String name = res != 0 ? "Przypomnienia – śmiech (" + sound.substring(6) + ")" : "Przypomnienia";
        NotificationChannel channel = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(uri, new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);
        return id;
    }

    static void createRingChannel(Context c) {
        NotificationChannel channel = new NotificationChannel(
                RING_CHANNEL, "Budzik", NotificationManager.IMPORTANCE_HIGH);
        // The sound is played by AlarmService on the alarm volume stream.
        channel.setSound(null, null);
        c.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
}
