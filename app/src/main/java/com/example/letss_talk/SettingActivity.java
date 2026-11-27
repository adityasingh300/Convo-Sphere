package com.example.letss_talk;

import android.app.ProgressDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;
import com.google.firebase.storage.FirebaseStorage;
import com.google.firebase.storage.StorageReference;
import com.squareup.picasso.Picasso;

import java.util.HashMap;
import java.util.Map;

/**
 * Profile settings screen allowing users to update display name, status line, and avatar.
 */
public class SettingActivity extends AppCompatActivity {
    private ImageView setprofile;
    private EditText setname, setstatus;
    private FirebaseAuth auth;
    private FirebaseDatabase database;
    private FirebaseStorage storage;
    private Uri setImageUri;
    private String existingProfileUrl = "";
    private ProgressDialog progressDialog;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_setting);

        auth = FirebaseAuth.getInstance();
        database = FirebaseDatabase.getInstance();
        storage = FirebaseStorage.getInstance();

        setprofile = findViewById(R.id.settingprofile);
        setname = findViewById(R.id.settingname);
        setstatus = findViewById(R.id.settingstatus);
        Button donebut = findViewById(R.id.donebutt);

        progressDialog = new ProgressDialog(this);
        progressDialog.setMessage("Saving profile...");
        progressDialog.setCancelable(false);

        String uid = auth.getUid();
        if (uid == null) {
            finish();
            return;
        }

        DatabaseReference reference = database.getReference().child("user").child(uid);
        reference.addListenerForSingleValueEvent(new ValueEventListener() {
            @Override
            public void onDataChange(@NonNull DataSnapshot snapshot) {
                if (snapshot.exists()) {
                    String name = snapshot.child("userName").getValue(String.class);
                    String profile = snapshot.child("profilepic").getValue(String.class);
                    String status = snapshot.child("status").getValue(String.class);
                    existingProfileUrl = profile != null ? profile : "";

                    setname.setText(name != null ? name : "");
                    setstatus.setText(status != null ? status : "");
                    if (!existingProfileUrl.isEmpty()) {
                        Picasso.get().load(existingProfileUrl).into(setprofile);
                    }
                }
            }

            @Override
            public void onCancelled(@NonNull DatabaseError error) {
                Toast.makeText(SettingActivity.this, "Failed to load profile", Toast.LENGTH_SHORT).show();
            }
        });

        setprofile.setOnClickListener(view -> {
            Intent intent = new Intent();
            intent.setType("image/*");
            intent.setAction(Intent.ACTION_GET_CONTENT);
            startActivityForResult(Intent.createChooser(intent, "Select Picture"), 10);
        });

        donebut.setOnClickListener(view -> {
            String name = setname.getText().toString().trim();
            String status = setstatus.getText().toString().trim();
            if (name.isEmpty()) {
                setname.setError("Name cannot be empty");
                return;
            }
            progressDialog.show();

            if (setImageUri != null) {
                StorageReference fileRef = storage.getReference().child("upload").child(uid);
                fileRef.putFile(setImageUri).addOnCompleteListener(uploadTask -> {
                    if (uploadTask.isSuccessful()) {
                        fileRef.getDownloadUrl().addOnSuccessListener(uri -> saveFields(reference, name, status, uri.toString()));
                    } else {
                        progressDialog.dismiss();
                        Toast.makeText(SettingActivity.this, "Image upload failed", Toast.LENGTH_SHORT).show();
                    }
                });
            } else {
                saveFields(reference, name, status, existingProfileUrl);
            }
        });
    }

    private void saveFields(DatabaseReference ref, String name, String status, String profilePicUrl) {
        Map<String, Object> updates = new HashMap<>();
        updates.put("userName", name);
        updates.put("status", status);
        updates.put("profilepic", profilePicUrl);

        ref.updateChildren(updates).addOnCompleteListener(task -> {
            progressDialog.dismiss();
            if (task.isSuccessful()) {
                Toast.makeText(SettingActivity.this, "Profile saved", Toast.LENGTH_SHORT).show();
                startActivity(new Intent(SettingActivity.this, MainActivity.class));
                finish();
            } else {
                Toast.makeText(SettingActivity.this, "Failed to update profile", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, @Nullable Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == 10 && resultCode == RESULT_OK && data != null) {
            setImageUri = data.getData();
            setprofile.setImageURI(setImageUri);
        }
    }
}
