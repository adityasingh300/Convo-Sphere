package com.example.letss_talk;

import android.annotation.SuppressLint;
import android.app.ProgressDialog;
import android.content.Intent;
import android.os.Bundle;
import android.text.TextUtils;
import android.text.method.HideReturnsTransformationMethod;
import android.text.method.PasswordTransformationMethod;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;

/**
 * Login screen backed by Firebase Authentication.
 */
public class login extends AppCompatActivity {

    private static final String EMAIL_PATTERN = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$";
    private EditText email, password;
    private FirebaseAuth auth;
    private ProgressDialog progressDialog;

    @SuppressLint("MissingInflatedId")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_login);
        if (getSupportActionBar() != null) getSupportActionBar().hide();

        progressDialog = new ProgressDialog(this);
        progressDialog.setMessage("Signing in...");
        progressDialog.setCancelable(false);

        auth = FirebaseAuth.getInstance();
        TextView signupButton = findViewById(R.id.Signbuton);
        Button loginButton = findViewById(R.id.Logbutton);
        email = findViewById(R.id.editTextLogEmail);
        password = findViewById(R.id.editTextNumberLogPassword);
        ImageView eyeToggle = findViewById(R.id.ShowHideEye);
        TextView resetLink = findViewById(R.id.resetButton);

        password.setTransformationMethod(PasswordTransformationMethod.getInstance());
        eyeToggle.setImageResource(R.drawable.hide_eye);
        eyeToggle.setOnClickListener(view -> {
            if (password.getTransformationMethod() instanceof PasswordTransformationMethod) {
                password.setTransformationMethod(HideReturnsTransformationMethod.getInstance());
                eyeToggle.setImageResource(R.drawable.show_eyes);
            } else {
                password.setTransformationMethod(PasswordTransformationMethod.getInstance());
                eyeToggle.setImageResource(R.drawable.hide_eye);
            }
        });

        signupButton.setOnClickListener(view -> {
            startActivity(new Intent(login.this, Registration.class));
            finish();
        });

        resetLink.setOnClickListener(view -> {
            startActivity(new Intent(login.this, ResetPassword.class));
            finish();
        });

        loginButton.setOnClickListener(view -> {
            String emailVal = email.getText().toString().trim();
            String passVal = password.getText().toString();

            if (TextUtils.isEmpty(emailVal)) {
                email.setError("Please enter your email");
                return;
            }
            if (TextUtils.isEmpty(passVal)) {
                password.setError("Please enter your password");
                return;
            }
            if (!emailVal.matches(EMAIL_PATTERN)) {
                email.setError("Enter a valid email address");
                return;
            }
            if (passVal.length() < 6) {
                password.setError("Password must be at least 6 characters");
                return;
            }

            progressDialog.show();
            auth.signInWithEmailAndPassword(emailVal, passVal).addOnCompleteListener(task -> {
                progressDialog.dismiss();
                if (task.isSuccessful()) {
                    Toast.makeText(login.this, "Welcome back!", Toast.LENGTH_SHORT).show();
                    startActivity(new Intent(login.this, MainActivity.class));
                    finish();
                } else {
                    String msg = task.getException() != null ? task.getException().getMessage() : "Authentication failed";
                    Toast.makeText(login.this, msg, Toast.LENGTH_SHORT).show();
                }
            });
        });
    }
}
