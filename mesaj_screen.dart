import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:provider/provider.dart';
import '../services/auth_service.dart';

class MesajScreen extends StatelessWidget {
  const MesajScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = Provider.of<AuthService>(context).currentUser;
    final TextEditingController controller = TextEditingController();

    return Scaffold(
      appBar: AppBar(title: const Text("Mesajlar")),
      body: Column(
        children: [
          Expanded(
            // Real-time onSnapshot karşılığı StreamBuilder
            child: StreamBuilder<QuerySnapshot>(
              stream: FirebaseFirestore.instance
                  .collection('messages')
                  .orderBy('timestamp', descending: true)
                  .snapshots(),
              builder: (context, snapshot) {
                if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
                
                var docs = snapshot.data!.docs;
                return ListView.builder(
                  reverse: true,
                  itemCount: docs.length,
                  itemBuilder: (context, index) {
                    var data = docs[index].data() as Map<String, dynamic>;
                    bool isMe = data['sender']['username'] == user?.username;
                    
                    return Align(
                      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                      child: Container(
                        margin: const EdgeInsets.all(8),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(
                          color: isMe ? const Color(0xFFDCF8C6) : Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          boxShadow: [BoxShadow(color: Colors.black12, blurRadius: 2)],
                        ),
                        child: Text(data['text'] ?? ""),
                      ),
                    );
                  },
                );
              },
            ),
          ),
          _buildInputArea(controller, user),
        ],
      ),
    );
  }

  Widget _buildInputArea(TextEditingController controller, dynamic user) {
    return Container(
      padding: const EdgeInsets.all(8),
      color: Colors.white,
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: controller,
              decoration: const InputDecoration(hintText: "Mesaj yazın..."),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.send, color: Color(0xFF103D7D)),
            onPressed: () {
              if (controller.text.isEmpty) return;
              FirebaseFirestore.instance.collection('messages').add({
                'text': controller.text,
                'sender': {'username': user.username, 'fullName': user.firstName},
                'timestamp': FieldValue.serverTimestamp(),
              });
              controller.clear();
            },
          )
        ],
      ),
    );
  }
}