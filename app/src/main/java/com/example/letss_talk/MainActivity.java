package com.example.letss_talk;

import android.annotation.SuppressLint;
import android.app.Dialog;
import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.Log;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;

import java.util.ArrayList;

/**
 * Main screen displaying registered contacts with real-time search and presence tracking.
 */
public class MainActivity extends AppCompatActivity {

    private static final String TAG = "MainActivity";
    private FirebaseAuth auth;
    private FirebaseDatabase database;
    private DatabaseReference userStatusRef;
    private UserAdpter adapter;
    private final ArrayList<Users> fullUserList = new ArrayList<>();
    private final ArrayList<Users> filteredList = new ArrayList<>();

    @SuppressLint("MissingInflatedId")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        if (getSupportActionBar() != null) getSupportActionBar().hide();

        auth = FirebaseAuth.getInstance();
        database = FirebaseDatabase.getInstance();

        ImageView setbut = findViewById(R.id.settingBut);
        ImageView imglogout = findViewById(R.id.logoutimg);
        EditText searchInput = findViewById(R.id.searchUsersInput);
        RecyclerView mainUserRecyclerView = findViewById(R.id.mainUserRecyclerView);

        if (mainUserRecyclerView != null) {
            mainUserRecyclerView.setLayoutManager(new LinearLayoutManager(this));
            adapter = new UserAdpter(this, filteredList);
            mainUserRecyclerView.setAdapter(adapter);
        }

        if (searchInput != null) {
            searchInput.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
                @Override public void onTextChanged(CharSequence s, int start, int before, int count) {
                    filterUsers(s != null ? s.toString() : "");
                }
                @Override public void afterTextChanged(Editable s) {}
            });
        }

        if (setbut != null) {
            setbut.setOnClickListener(v -> startActivity(new Intent(MainActivity.this, SettingActivity.class)));
        }

        if (imglogout != null) {
            imglogout.setOnClickListener(v -> showLogoutDialog());
        }

        String currentUid = auth.getUid();
        if (currentUid != null) {
            userStatusRef = database.getReference().child("user").child(currentUid).child("online");
            userStatusRef.setValue(true);
            userStatusRef.onDisconnect().setValue(false);
        }

        DatabaseReference reference = database.getReference().child("user");
        reference.addValueEventListener(new ValueEventListener() {
            @SuppressLint("NotifyDataSetChanged")
            @Override
            public void onDataChange(@NonNull DataSnapshot snapshot) {
                fullUserList.clear();
                String me = auth.getUid();
                for (DataSnapshot ds : snapshot.getChildren()) {
                    Users u = ds.getValue(Users.class);
                    if (u != null && (me == null || !me.equals(u.getUserId()))) {
                        fullUserList.add(u);
                    }
                }
                String query = searchInput != null ? searchInput.getText().toString() : "";
                filterUsers(query);
            }

            @Override
            public void onCancelled(@NonNull DatabaseError error) {
                Log.e(TAG, "Firebase Database error: " + error.getMessage());
            }
        });
    }

    @SuppressLint("NotifyDataSetChanged")
    private void filterUsers(String query) {
        filteredList.clear();
        String q = query.trim().toLowerCase();
        for (Users u : fullUserList) {
            String name = u.getUserName() != null ? u.getUserName().toLowerCase() : "";
            String status = u.getStatus() != null ? u.getStatus().toLowerCase() : "";
            if (q.isEmpty() || name.contains(q) || status.contains(q)) {
                filteredList.add(u);
            }
        }
        if (adapter != null) adapter.notifyDataSetChanged();
    }

    private void showLogoutDialog() {
        Dialog dialog = new Dialog(MainActivity.this, R.style.dialoge);
        dialog.setContentView(R.layout.dialog);
        Button yes = dialog.findViewById(R.id.yesbnt);
        Button no = dialog.findViewById(R.id.nobnt);
        yes.setOnClickListener(v -> {
            if (userStatusRef != null) userStatusRef.setValue(false);
            FirebaseAuth.getInstance().signOut();
            startActivity(new Intent(MainActivity.this, login.class));
            finish();
        });
        no.setOnClickListener(v -> dialog.dismiss());
        dialog.show();
    }
}
