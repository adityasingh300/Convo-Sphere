package com.example.letss_talk;

import android.annotation.SuppressLint;
import android.app.ProgressDialog;
import android.content.Intent;
import android.net.Uri;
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
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.storage.FirebaseStorage;
import com.google.firebase.storage.StorageReference;

import de.hdodenhof.circleimageview.CircleImageView;

/**
 * User registration screen backed by Firebase Auth, Storage, and Realtime Database.
 */
public class Registration extends AppCompatActivity {

    private static final String EMAIL_PATTERN = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$";
    private static final String PHONE_PATTERN = "^\\+?[0-9]{1,3}?[-. ]?(\\(?\\d{1,4}\\)?)[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,9}$";

    private EditText username, email, phone, password, repassword;
    private CircleImageView profileImg;
    private FirebaseAuth auth;
    private FirebaseDatabase database;
    private FirebaseStorage storage;
    private Uri imageURI;
    private ProgressDialog progressDialog;

    @SuppressLint("MissingInflatedId")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_registration);
        if (getSupportActionBar() != null) getSupportActionBar().hide();

        progressDialog = new ProgressDialog(this);
        progressDialog.setMessage("Creating your account...");
        progressDialog.setCancelable(false);

        database = FirebaseDatabase.getInstance();
        storage = FirebaseStorage.getInstance();
        auth = FirebaseAuth.getInstance();

        TextView loginbutton = findViewById(R.id.loginagain);
        username = findViewById(R.id.rgusername);
        phone = findViewById(R.id.rgphone);
        email = findViewById(R.id.rgemail);
        password = findViewById(R.id.rgpassword);
        repassword = findViewById(R.id.rgrepassword);
        profileImg = findViewById(R.id.profilerg0);
        Button signup = findViewById(R.id.buttonsign);
        ImageView eye1 = findViewById(R.id.ShowHideEye1);
        ImageView eye2 = findViewById(R.id.ShowHideEye2);

        configurePasswordToggle(password, eye1);
        configurePasswordToggle(repassword, eye2);

        loginbutton.setOnClickListener(view -> {
            startActivity(new Intent(Registration.this, login.class));
            finish();
        });

        profileImg.setOnClickListener(view -> {
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.setType("image/*");
            startActivityForResult(Intent.createChooser(intent, "Select Picture"), 10);
        });

        signup.setOnClickListener(view -> handleSignUp());
    }

    private void configurePasswordToggle(EditText field, ImageView toggleIcon) {
        field.setTransformationMethod(PasswordTransformationMethod.getInstance());
        toggleIcon.setImageResource(R.drawable.hide_eye);
        toggleIcon.setOnClickListener(v -> {
            if (field.getTransformationMethod() instanceof PasswordTransformationMethod) {
                field.setTransformationMethod(HideReturnsTransformationMethod.getInstance());
                toggleIcon.setImageResource(R.drawable.show_eyes);
            } else {
                field.setTransformationMethod(PasswordTransformationMethod.getInstance());
                toggleIcon.setImageResource(R.drawable.hide_eye);
            }
        });
    }

    private void handleSignUp() {
        String name = username.getText().toString().trim();
        String phoneVal = phone.getText().toString().trim();
        String emailVal = email.getText().toString().trim();
        String passVal = password.getText().toString();
        String rPassVal = repassword.getText().toString();
        String defaultStatus = "Hey, I'm using ConvoSphere!";

        if (TextUtils.isEmpty(name) || TextUtils.isEmpty(phoneVal) || TextUtils.isEmpty(emailVal)
                || TextUtils.isEmpty(passVal) || TextUtils.isEmpty(rPassVal)) {
            Toast.makeText(this, "Please fill out all fields", Toast.LENGTH_SHORT).show();
            return;
        }
        if (!emailVal.matches(EMAIL_PATTERN)) {
            email.setError("Enter a valid email address");
            return;
        }
        if (!phoneVal.matches(PHONE_PATTERN) || phoneVal.length() < 10) {
            phone.setError("Enter a valid phone number");
            return;
        }
        if (passVal.length() < 6) {
            password.setError("Password must be at least 6 characters");
            return;
        }
        if (!passVal.equals(rPassVal)) {
            repassword.setError("Passwords do not match");
            return;
        }

        progressDialog.show();
        auth.createUserWithEmailAndPassword(emailVal, passVal).addOnCompleteListener(task -> {
            if (!task.isSuccessful() || task.getResult().getUser() == null) {
                progressDialog.dismiss();
                String err = task.getException() != null ? task.getException().getMessage() : "Registration failed";
                Toast.makeText(Registration.this, err, Toast.LENGTH_SHORT).show();
                return;
            }

            String id = task.getResult().getUser().getUid();
            DatabaseReference dbRef = database.getReference().child("user").child(id);
            StorageReference storageRef = storage.getReference().child("Upload").child(id);

            if (imageURI != null) {
                storageRef.putFile(imageURI).addOnCompleteListener(upTask -> {
                    if (upTask.isSuccessful()) {
                        storageRef.getDownloadUrl().addOnSuccessListener(uri ->
                                persistUserRecord(dbRef, new Users(id, name, phoneVal, emailVal, uri.toString(), defaultStatus)));
                    } else {
                        persistUserRecord(dbRef, new Users(id, name, phoneVal, emailVal, "", defaultStatus));
                    }
                });
            } else {
                persistUserRecord(dbRef, new Users(id, name, phoneVal, emailVal, "", defaultStatus));
            }
        });
    }

    private void persistUserRecord(DatabaseReference dbRef, Users user) {
        dbRef.setValue(user).addOnCompleteListener(task -> {
            progressDialog.dismiss();
            if (task.isSuccessful()) {
                Toast.makeText(Registration.this, "Account created successfully", Toast.LENGTH_SHORT).show();
                startActivity(new Intent(Registration.this, login.class));
                finish();
            } else {
                Toast.makeText(Registration.this, "Failed to save profile record", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 10 && resultCode == RESULT_OK && data != null) {
            imageURI = data.getData();
            profileImg.setImageURI(imageURI);
        }
    }
}
