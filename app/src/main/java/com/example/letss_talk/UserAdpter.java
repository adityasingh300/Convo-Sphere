package com.example.letss_talk;

import android.content.Intent;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.squareup.picasso.Picasso;

import java.util.ArrayList;

import de.hdodenhof.circleimageview.CircleImageView;

/**
 * RecyclerView adapter displaying contact rows with status line and online indicator.
 */
public class UserAdpter extends RecyclerView.Adapter<UserAdpter.ViewHolder> {
    private final MainActivity mainActivity;
    private final ArrayList<Users> arrayList;

    public UserAdpter(MainActivity mainActivity, ArrayList<Users> arrayList) {
        this.mainActivity = mainActivity;
        this.arrayList = arrayList != null ? arrayList : new ArrayList<>();
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(mainActivity).inflate(R.layout.user_item, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        Users users = arrayList.get(position);
        holder.username.setText(users.getUserName() != null ? users.getUserName() : "User");
        String subtitle = users.getLastMessage() != null && !users.getLastMessage().isEmpty()
                ? users.getLastMessage()
                : (users.getStatus() != null ? users.getStatus() : "Hey there!");
        holder.userstatus.setText(subtitle);

        if (holder.onlineDot != null) {
            holder.onlineDot.setVisibility(users.isOnline() ? View.VISIBLE : View.GONE);
        }

        if (users.getProfilepic() != null && !users.getProfilepic().isEmpty()) {
            Picasso.get().load(users.getProfilepic()).placeholder(R.drawable.man).error(R.drawable.man).into(holder.userimg);
        } else {
            holder.userimg.setImageResource(R.drawable.man);
        }

        holder.itemView.setOnClickListener(view -> {
            Intent intent = new Intent(mainActivity, chatwindo.class);
            intent.putExtra("nameeee", users.getUserName());
            intent.putExtra("reciverImg", users.getProfilepic());
            intent.putExtra("uid", users.getUserId());
            mainActivity.startActivity(intent);
        });
    }

    @Override
    public int getItemCount() {
        return arrayList.size();
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        CircleImageView userimg;
        TextView username;
        TextView userstatus;
        View onlineDot;

        ViewHolder(@NonNull View itemView) {
            super(itemView);
            userimg = itemView.findViewById(R.id.userimg);
            username = itemView.findViewById(R.id.username);
            userstatus = itemView.findViewById(R.id.userstatus);
            onlineDot = itemView.findViewById(R.id.onlineStatusDot);
        }
    }
}
