package com.example.letss_talk;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.EdgeToEdge;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;
import com.squareup.picasso.Picasso;

import java.util.ArrayList;
import java.util.Date;

import de.hdodenhof.circleimageview.CircleImageView;

/**
 * Real-time 1:1 chat window with typing status, formatted timestamps, and message deletion.
 */
public class chatwindo extends AppCompatActivity {
    String reciverimg, reciverUid, reciverName, SenderUID;
    CircleImageView profile;
    TextView reciverNName, typingIndicator;
    FirebaseDatabase database;
    FirebaseAuth firebaseAuth;
    public static String senderImg = "";
    public static String reciverIImg = "";
    CardView sendbtn;
    EditText textmsg;
    String senderRoom, reciverRoom;
    RecyclerView messageAdpter;
    ArrayList<msgModelclass> messagesArrayList;
    messagesAdpter mmessagesAdpter;

    @SuppressLint("MissingInflatedId")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_chatwindo);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        if (getSupportActionBar() != null) getSupportActionBar().hide();

        database = FirebaseDatabase.getInstance();
        firebaseAuth = FirebaseAuth.getInstance();
        reciverName = getIntent().getStringExtra("nameeee");
        reciverimg = getIntent().getStringExtra("reciverImg");
        reciverUid = getIntent().getStringExtra("uid");

        messagesArrayList = new ArrayList<>();
        sendbtn = findViewById(R.id.sendbtnn);
        textmsg = findViewById(R.id.textmsg);
        reciverNName = findViewById(R.id.recivername);
        typingIndicator = findViewById(R.id.typingIndicator);
        profile = findViewById(R.id.profileimgg);
        messageAdpter = findViewById(R.id.msgadpter);

        LinearLayoutManager linearLayoutManager = new LinearLayoutManager(this);
        linearLayoutManager.setStackFromEnd(true);
        messageAdpter.setLayoutManager(linearLayoutManager);

        SenderUID = firebaseAuth.getUid() != null ? firebaseAuth.getUid() : "";
        senderRoom = SenderUID + reciverUid;
        reciverRoom = reciverUid + SenderUID;

        mmessagesAdpter = new messagesAdpter(chatwindo.this, messagesArrayList, senderRoom, reciverRoom);
        messageAdpter.setAdapter(mmessagesAdpter);

        if (reciverimg != null && !reciverimg.isEmpty()) {
            Picasso.get().load(reciverimg).placeholder(R.drawable.man).error(R.drawable.man).into(profile);
        } else {
            profile.setImageResource(R.drawable.man);
        }
        reciverNName.setText(reciverName != null ? reciverName : "Chat");

        DatabaseReference chatreference = database.getReference().child("chats").child(senderRoom).child("messages");
        chatreference.addValueEventListener(new ValueEventListener() {
            @SuppressLint("NotifyDataSetChanged")
            @Override
            public void onDataChange(@NonNull DataSnapshot snapshot) {
                messagesArrayList.clear();
                for (DataSnapshot ds : snapshot.getChildren()) {
                    msgModelclass msg = ds.getValue(msgModelclass.class);
                    if (msg != null) {
                        msg.setMessageId(ds.getKey());
                        messagesArrayList.add(msg);
                    }
                }
                mmessagesAdpter.notifyDataSetChanged();
                if (!messagesArrayList.isEmpty()) {
                    messageAdpter.scrollToPosition(messagesArrayList.size() - 1);
                }
            }

            @Override
            public void onCancelled(@NonNull DatabaseError error) {}
        });

        DatabaseReference myRef = database.getReference().child("user").child(SenderUID);
        myRef.addValueEventListener(new ValueEventListener() {
            @Override
            public void onDataChange(@NonNull DataSnapshot snapshot) {
                Object pic = snapshot.child("profilepic").getValue();
                senderImg = pic != null ? pic.toString() : "";
                reciverIImg = reciverimg != null ? reciverimg : "";
            }

            @Override
            public void onCancelled(@NonNull DatabaseError error) {}
        });

        // Real-time typing indicator sync
        DatabaseReference myTypingRef = database.getReference().child("typing").child(senderRoom).child(SenderUID);
        DatabaseReference peerTypingRef = database.getReference().child("typing").child(reciverRoom).child(reciverUid);
        myTypingRef.onDisconnect().setValue(false);

        peerTypingRef.addValueEventListener(new ValueEventListener() {
            @Override
            public void onDataChange(@NonNull DataSnapshot snapshot) {
                Boolean isTyping = snapshot.getValue(Boolean.class);
                if (typingIndicator != null) {
                    typingIndicator.setVisibility(Boolean.TRUE.equals(isTyping) ? View.VISIBLE : View.GONE);
                }
            }

            @Override
            public void onCancelled(@NonNull DatabaseError error) {}
        });

        textmsg.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {
                myTypingRef.setValue(s != null && s.length() > 0);
            }
            @Override public void afterTextChanged(Editable s) {}
        });

        sendbtn.setOnClickListener(view -> {
            String message = textmsg.getText().toString().trim();
            if (message.isEmpty()) {
                Toast.makeText(chatwindo.this, "Enter a message first", Toast.LENGTH_SHORT).show();
                return;
            }
            textmsg.setText("");
            myTypingRef.setValue(false);

            long ts = new Date().getTime();
            msgModelclass msg = new msgModelclass(message, SenderUID, ts);
            DatabaseReference senderPush = database.getReference().child("chats").child(senderRoom).child("messages").push();
            String msgKey = senderPush.getKey();
            msg.setMessageId(msgKey);

            senderPush.setValue(msg).addOnCompleteListener(task -> {
                if (msgKey != null) {
                    database.getReference().child("chats").child(reciverRoom).child("messages").child(msgKey).setValue(msg);
                }
                database.getReference().child("user").child(SenderUID).child("lastMessage").setValue(message);
            });
        });
    }
}
