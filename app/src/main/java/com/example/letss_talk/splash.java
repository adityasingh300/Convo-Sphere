package com.example.letss_talk;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.animation.Animation;
import android.view.animation.AnimationUtils;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;

/**
 * Branded splash screen with animated intro and Firebase Auth auto-login routing.
 */
public class splash extends AppCompatActivity {
    private FirebaseAuth auth;
    private FirebaseAuth.AuthStateListener authStateListener;

    @SuppressLint("WrongViewCast")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);
        if (getSupportActionBar() != null) getSupportActionBar().hide();

        TextView logo = findViewById(R.id.textView3);
        TextView name = findViewById(R.id.NameOriginal);
        TextView one = findViewById(R.id.name1);
        TextView two = findViewById(R.id.name2);
        TextView three = findViewById(R.id.name3);
        TextView five = findViewById(R.id.name5);

        Animation topAnim = AnimationUtils.loadAnimation(this, R.anim.top_animation);
        Animation bottomAnim = AnimationUtils.loadAnimation(this, R.anim.bottom_animation);

        logo.setAnimation(topAnim);
        name.setAnimation(bottomAnim);
        one.setAnimation(bottomAnim);
        two.setAnimation(bottomAnim);
        three.setAnimation(bottomAnim);
        five.setAnimation(bottomAnim);

        auth = FirebaseAuth.getInstance();
        authStateListener = new FirebaseAuth.AuthStateListener() {
            @Override
            public void onAuthStateChanged(@NonNull FirebaseAuth firebaseAuth) {
                Class<?> dest = firebaseAuth.getCurrentUser() != null ? MainActivity.class : login.class;
                startActivity(new Intent(splash.this, dest));
                finish();
            }
        };

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (auth != null && authStateListener != null) {
                auth.addAuthStateListener(authStateListener);
            }
        }, 2500);
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (auth != null && authStateListener != null) {
            auth.removeAuthStateListener(authStateListener);
        }
    }
}
