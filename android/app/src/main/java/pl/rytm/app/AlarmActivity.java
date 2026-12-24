package pl.rytm.app;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

/** Full-screen alarm shown over the lock screen. */
public class AlarmActivity extends Activity {
    static final String ACTION_CLOSE = "pl.rytm.app.CLOSE_ALARM";

    private final BroadcastReceiver close = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            finish();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.rgb(10, 19, 32));
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        root.setPadding(pad, pad, pad, pad);

        TextClock clock = new TextClock(this);
        clock.setFormat24Hour("HH:mm");
        clock.setFormat12Hour("HH:mm");
        style(clock, 72);
        root.addView(clock);
        root.addView(text(getIntent().getStringExtra("title"), 24));
        root.addView(text(getIntent().getStringExtra("body"), 16));
        root.addView(button("Wyłącz", AlarmService.ACTION_STOP));
        root.addView(button("Drzemka 9 min", AlarmService.ACTION_SNOOZE));
        setContentView(root);

        ContextCompat.registerReceiver(this, close, new IntentFilter(ACTION_CLOSE),
                ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    private TextView text(String value, int size) {
        TextView view = new TextView(this);
        view.setText(value);
        style(view, size);
        return view;
    }

    private void style(TextView view, int size) {
        view.setTextSize(size);
        view.setTextColor(Color.WHITE);
        view.setGravity(Gravity.CENTER);
        view.setPadding(0, 12, 0, 12);
    }

    private Button button(String label, String action) {
        Button button = new Button(this);
        button.setText(label);
        button.setTextSize(20);
        button.setMinHeight((int) (64 * getResources().getDisplayMetrics().density));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        params.topMargin = 24;
        button.setLayoutParams(params);
        button.setOnClickListener(v -> {
            startService(new Intent(this, AlarmService.class).setAction(action));
            finish();
        });
        return button;
    }

    @Override
    protected void onDestroy() {
        unregisterReceiver(close);
        super.onDestroy();
    }
}
