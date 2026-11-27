package com.example.letss_talk;

import static com.example.letss_talk.chatwindo.reciverIImg;
import static com.example.letss_talk.chatwindo.senderImg;

import android.app.AlertDialog;
import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.database.FirebaseDatabase;
import com.squareup.picasso.Picasso;

import java.util.ArrayList;

import de.hdodenhof.circleimageview.CircleImageView;

/**
 * RecyclerView adapter rendering sent/received message bubbles, timestamps, and real message deletion.
 */
public class messagesAdpter extends RecyclerView.Adapter<RecyclerView.ViewHolder> {
    private final Context context;
    private final ArrayList<msgModelclass> messagesList;
    private final String senderRoom;
    private final String receiverRoom;
    private static final int ITEM_SEND = 1;
    private static final int ITEM_RECEIVE = 2;

    public messagesAdpter(Context context, ArrayList<msgModelclass> messagesList) {
        this(context, messagesList, "", "");
    }

    public messagesAdpter(Context context, ArrayList<msgModelclass> messagesList, String senderRoom, String receiverRoom) {
        this.context = context;
        this.messagesList = messagesList;
        this.senderRoom = senderRoom;
        this.receiverRoom = receiverRoom;
    }

    @NonNull
    @Override
    public RecyclerView.ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        if (viewType == ITEM_SEND) {
            View view = LayoutInflater.from(context).inflate(R.layout.sender, parent, false);
            return new SenderViewHolder(view);
        }
        View view = LayoutInflater.from(context).inflate(R.layout.reciever, parent, false);
        return new ReceiverViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull RecyclerView.ViewHolder holder, int position) {
        msgModelclass message = messagesList.get(position);

        holder.itemView.setOnLongClickListener(view -> {
            new AlertDialog.Builder(context)
                    .setTitle("Delete Message")
                    .setMessage("Remove this message from the conversation?")
                    .setPositiveButton("Delete", (dialogInterface, i) -> deleteMessage(message))
                    .setNegativeButton("Cancel", (dialogInterface, i) -> dialogInterface.dismiss())
                    .show();
            return true;
        });

        if (holder instanceof SenderViewHolder viewHolder) {
            viewHolder.msgtxt.setText(message.getMessage());
            if (viewHolder.timeTxt != null) viewHolder.timeTxt.setText(message.getFormattedTime());
            loadAvatar(senderImg, viewHolder.circleImageView);
        } else if (holder instanceof ReceiverViewHolder viewHolder) {
            viewHolder.msgtxt.setText(message.getMessage());
            if (viewHolder.timeTxt != null) viewHolder.timeTxt.setText(message.getFormattedTime());
            loadAvatar(reciverIImg, viewHolder.circleImageView);
        }
    }

    private void loadAvatar(String uri, CircleImageView target) {
        if (uri != null && !uri.isEmpty()) {
            Picasso.get().load(uri).placeholder(R.drawable.man).error(R.drawable.man).into(target);
        } else {
            target.setImageResource(R.drawable.man);
        }
    }

    private void deleteMessage(msgModelclass msg) {
        if (msg.getMessageId() == null || senderRoom.isEmpty()) return;
        FirebaseDatabase db = FirebaseDatabase.getInstance();
        db.getReference().child("chats").child(senderRoom).child("messages").child(msg.getMessageId()).removeValue();
        if (!receiverRoom.isEmpty()) {
            db.getReference().child("chats").child(receiverRoom).child("messages").child(msg.getMessageId()).removeValue();
        }
    }

    @Override
    public int getItemCount() {
        return messagesList.size();
    }

    @Override
    public int getItemViewType(int position) {
        msgModelclass message = messagesList.get(position);
        String uid = FirebaseAuth.getInstance().getUid();
        if (uid != null && uid.equals(message.getSenderid())) {
            return ITEM_SEND;
        }
        return ITEM_RECEIVE;
    }

    static class SenderViewHolder extends RecyclerView.ViewHolder {
        CircleImageView circleImageView;
        TextView msgtxt;
        TextView timeTxt;

        SenderViewHolder(@NonNull View itemView) {
            super(itemView);
            circleImageView = itemView.findViewById(R.id.profilerggg);
            msgtxt = itemView.findViewById(R.id.msgsendertyp);
            timeTxt = itemView.findViewById(R.id.msgTimeSender);
        }
    }

    static class ReceiverViewHolder extends RecyclerView.ViewHolder {
        CircleImageView circleImageView;
        TextView msgtxt;
        TextView timeTxt;

        ReceiverViewHolder(@NonNull View itemView) {
            super(itemView);
            circleImageView = itemView.findViewById(R.id.pro);
            msgtxt = itemView.findViewById(R.id.recivertextset);
            timeTxt = itemView.findViewById(R.id.msgTimeReceiver);
        }
    }
}
