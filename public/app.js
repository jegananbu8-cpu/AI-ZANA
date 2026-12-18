/* AI ZANA - Frontend JavaScript */
document.addEventListener('DOMContentLoaded', () => {
  // Read Firebase config from meta tags
  const firebaseConfig = {
    apiKey: document.querySelector('meta[name="firebase-api-key"]')?.content || '',
    authDomain: document.querySelector('meta[name="firebase-auth-domain"]')?.content || '',
    projectId: document.querySelector('meta[name="firebase-project-id"]')?.content || '',
    storageBucket: document.querySelector('meta[name="firebase-storage-bucket"]')?.content || '',
    messagingSenderId: document.querySelector('meta[name="firebase-messaging-sender-id"]')?.content || '',
    appId: document.querySelector('meta[name="firebase-app-id"]')?.content || '',
    measurementId: document.querySelector('meta[name="firebase-measurement-id"]')?.content || ''
  };

  // Initialize Firebase
  const app = firebase.initializeApp(firebaseConfig);
  const auth = app.auth();
  const db = app.firestore();

  let currentConversationId = null;
  let isRenaming = false;

  // ==========================================
  // ELEMENT SELECTORS
  // ==========================================
  const authState = document.getElementById('authState');
  const chatState = document.getElementById('chatState');
  const loginBtn = document.getElementById('loginBtn');
  const signupBtn = document.getElementById('signupBtn');
  const conversationsList = document.getElementById('conversationsList');
  const emptyState = document.getElementById('emptyState');
  const newConversationBtn = document.getElementById('newConversationBtn');
  const messagesContainer = document.getElementById('messagesContainer');
  const emptyMessages = document.getElementById('emptyMessages');
  const conversationTitle = document.getElementById('conversationTitle');
  const chatHeader = document.getElementById('chatHeader');
  const renameConversationBtn = document.getElementById('renameConversationBtn');
  const deleteConversationBtn = document.getElementById('deleteConversationBtn');
  const closeChatBtn = document.getElementById('closeChatBtn');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const conversationsSidebar = document.querySelector('.sidebar');

  // ==========================================
  // AUTH STATE HANDLING
  // ==========================================

  // Listen for auth state changes
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      // User is signed in
      await setupUI(user.uid);
      authState.classList.add('hidden');
      chatState.classList.remove('hidden');
    } else {
      // User is signed out
      resetUI();
    }
  });

  // Login with Google
  loginBtn.addEventListener('click', () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).then((result) => {
      // User is now signed in, onAuthStateChanged will handle UI update
    }).catch((error) => {
      console.error('Google Sign In error:', error);
      alert('Failed to sign in. Please try again.');
    });
  });

  // Signup/Get Started
  signupBtn.addEventListener('click', () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).then((result) => {
      // User is now signed in
    }).catch((error) => {
      console.error('Google Sign In error:', error);
      alert('Failed to sign up. Please try again.');
    });
  });

  // ==========================================
  // UI SETUP AFTER AUTH
  // ==========================================

  async function setupUI(userId) {
    try {
      // Get user's conversations
      await loadConversations(userId);
      
      // Set up real-time listener for conversations
      setupConversationsListener(userId);
      
      // Set up input handling
      setupInputHandling(userId);
      
      // Initialize with first conversation if available
      const convs = document.querySelectorAll('.conversation-item');
      if (convs.length > 0) {
        selectConversation(convs[0].dataset.id);
      }
    } catch (error) {
      console.error('Error setting up UI:', error);
    }
  }

  function resetUI() {
    authState.classList.remove('hidden');
    chatState.classList.add('hidden');
    conversationsList.innerHTML = '';
    messagesContainer.innerHTML = '<p class="empty-messages">Start the conversation by sending a message below.</p>';
    currentConversationId = null;
    conversationTitle.textContent = 'New Conversation';
    renameConversationBtn.style.display = 'none';
    deleteConversationBtn.style.display = 'none';
    closeChatBtn.style.display = 'none';
  }

  // ==========================================
  // CONVERSATIONS LISTENER & LOADING
  // ==========================================

  async function loadConversations(userId) {
    try {
      const conversationsRef = db.collection('users').doc(userId).collection('conversations');
      const snapshot = await conversationsRef.orderBy('updatedAt', 'desc').get();
      
      conversationsList.innerHTML = '';
      
      if (snapshot.empty) {
        emptyState.classList.remove('hidden');
        return;
      }
      
      emptyState.classList.add('hidden');
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        const conversationItem = document.createElement('div');
        conversationItem.className = 'conversation-item';
        conversationItem.dataset.id = doc.id;
        conversationItem.innerHTML = `
          <span class="conversation-title ${data.unread ? 'unread' : ''}" title="${data.title || 'Untitled'}">
            ${data.title || 'New Conversation'}
          </span>
          <span class="conversation-preview" title="${data.lastPreview || ''}">
            ${data.lastPreview || ''}
          </span>
        `;
        
        // Click handler
        conversationItem.addEventListener('click', () => {
          selectConversation(doc.id);
        });
        
        // Right-click for menu (rename/delete)
        conversationItem.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          showConversationMenu(e, doc.id);
        });
        
        conversationsList.appendChild(conversationItem);
      });
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  }

  function setupConversationsListener(userId) {
    // Real-time listener for conversations
    const conversationsRef = db.collection('users').doc(userId).collection('conversations')
      .orderBy('updatedAt', 'desc');
    
    conversationsRef.onSnapshot((snapshot) => {
      // UI will be updated when conversation is selected/created
      // This just ensures the list stays in sync
      loadConversations(userId);
    });
  }

  // ==========================================
  // CONVERSATION SELECTION
  // ==========================================

  async function selectConversation(conversationId) {
    currentConversationId = conversationId;
    
    // Update UI
    const items = document.querySelectorAll('.conversation-item');
    items.forEach(item => {
      if (item.dataset.id === conversationId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
    
    // Load messages for this conversation
    await loadMessages(conversationId);
    
    // Update conversation title and show controls
    const convDoc = await db.collection('users').doc(firebase.auth().currentUser.uid)
      .collection('conversations').doc(conversationId).get();
    
    if (convDoc.exists) {
      const data = convDoc.data();
      conversationTitle.textContent = data.title || 'New Conversation';
    }
    
    // Show/hide conversation controls
    renameConversationBtn.style.display = '';
    deleteConversationBtn.style.display = '';
    closeChatBtn.style.display = '';
    
    // Scroll to bottom
    scrollToBottom();
  }

  async function loadMessages(conversationId) {
    try {
      const messagesRef = db.collection('users').doc(firebase.auth().currentUser.uid)
        .collection('conversations').doc(conversationId).collection('messages')
        .orderBy('timestamp');
      
      const snapshot = await messagesRef.get();
      
      messagesContainer.innerHTML = '';
      
      if (snapshot.empty) {
        emptyMessages.classList.remove('hidden');
        return;
      }
      
      emptyMessages.classList.add('hidden');
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        const messageElement = createMessageElement(data.role, data.content, data.timestamp);
        messagesContainer.appendChild(messageElement);
      });
      
      scrollToBottom();
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }

  function createMessageElement(role, content, timestamp) {
    const isUser = role === 'user';
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'assistant'}`;
    
    const avatarColor = isUser ? 'var(--primary)' : 'var(--text-muted)';
    const avatarText = isUser ? 'U' : 'A';
    
    messageDiv.innerHTML = `
      <div class="avatar" style="background: ${avatarColor}" title="${isUser ? 'You' : 'AI ZANA'}">
        ${avatarText}
      </div>
      <div class="message-content" id="msg-content">${escapeHtml(content)}</div>
      <div class="timestamp" id="msg-timestamp"></div>
    `;
    
    // Set timestamp
    if (timestamp) {
      const timeAgo = getTimeAgo(timestamp.toDate ? timestamp.toDate() : new Date(timestamp));
      messageDiv.querySelector('.timestamp').textContent = timeAgo;
    }
    
    return messageDiv;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);
    
    if (diffDays > 1) return `${diffDays}d ago`;
    if (diffHours > 0) return `${diffHours}h ago`;
    if (diffMins > 0) return `${diffMins}min ago`;
    return 'Just now';
  }

  function scrollToBottom() {
    messagesContainer.scrollTo({
      top: messagesContainer.scrollHeight,
      behavior: 'smooth'
    });
  }

  // ==========================================
  // INPUT HANDLING
  // ==========================================

  function setupInputHandling(userId) {
    // Send message on button click
    sendBtn.addEventListener('click', () => sendMessage(userId));
    
    // Send message on Enter key (Ctrl+Enter or Cmd+Enter)
    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        sendMessage(userId);
      }
    });
    
    // Auto-resize textarea
    messageInput.addEventListener('input', () => {
      messageInput.style.height = 'auto';
      messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + 'px';
    });
    
    // Handle window blur/resize
    window.addEventListener('resize', () => {
      messageInput.style.height = 'auto';
      messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + 'px';
    });
  }

  async function sendMessage(userId) {
    const content = messageInput.value.trim();
    if (!content || !currentConversationId) return;
    
    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    // Add user message to UI immediately
    const now = admin.firestore.FieldValue.serverTimestamp();
    const userMessageDiv = createMessageElement('user', content, now);
    messagesContainer.appendChild(userMessageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // Save user message to Firestore
    const userMessageId = crypto.randomUUID();
    await db.collection('users').doc(userId).collection('conversations')
      .doc(currentConversationId).collection('messages').doc(userMessageId).set({
        messageId: userMessageId,
        role: 'user',
        content,
        timestamp: now,
      });
    
    // Get Gemini response from backend
    try {
      const response = await fetch(`/api/send-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: currentConversationId,
          content: content,
          userId: userId,
        }),
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.error) {
        console.error('Backend error:', data.error);
        const errorDiv = document.createElement('div');
        errorDiv.className = 'message assistant';
        errorDiv.innerHTML = `<div class="avatar" style="background: var(--text-muted)" title="AI ZANA">A</div><div class="message-content">${escapeHtml(data.error)}</div><div class="timestamp"></div>`;
        messagesContainer.appendChild(errorDiv);
        scrollToBottom();
        return;
      }
      
      // Add assistant message to UI
      const assistantMessageDiv = createMessageElement('assistant', data.assistantMessage, now);
      messagesContainer.appendChild(assistantMessageDiv);
      scrollToBottom();
      
      // Save assistant message to Firestore
      const assistantMessageId = crypto.randomUUID();
      await db.collection('users').doc(userId).collection('conversations')
        .doc(currentConversationId).collection('messages').doc(assistantMessageId).set({
          messageId: assistantMessageId,
          role: 'assistant',
          content: data.assistantMessage,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
        });
      
      // Update conversation updatedAt
      await db.collection('users').doc(userId).collection('conversations')
        .doc(currentConversationId).update({ updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      
    } catch (error) {
      console.error('Error sending message:', error);
      const errorDiv = document.createElement('div');
      errorDiv.className = 'message assistant';
      errorDiv.innerHTML = `<div class="avatar" style="background: var(--text-muted)" title="AI ZANA">A</div><div class="message-content">Sorry, I encountered an error. Please try again.</div><div class="timestamp"></div>`;
      messagesContainer.appendChild(errorDiv);
      scrollToBottom();
    }
  }

  // ==========================================
  // CONVERSATION MANAGEMENT
  // ==========================================

  // New conversation
  newConversationBtn.addEventListener('click', async () => {
    const conversationId = crypto.randomUUID();
    const now = admin.firestore.FieldValue.serverTimestamp();
    
    await db.collection('users').doc(firebase.auth().currentUser.uid).collection('conversations').doc(conversationId).set({
      conversationId,
      title: 'New Conversation',
      createdAt: now,
      updatedAt: now,
    });
    
    // Select the new conversation
    selectConversation(conversationId);
  });

  // Rename conversation
  renameConversationBtn.addEventListener('click', () => {
    const currentTitle = conversationTitle.textContent.trim();
    const newTitle = prompt('Rename conversation:', currentTitle);
    if (newTitle && newTitle.trim()) {
      renameConversation(newTitle.trim());
    }
  });

  async function renameConversation(newTitle) {
    if (!currentConversationId) return;
    
    await db.collection('users').doc(firebase.auth().currentUser.uid).collection('conversations')
      .doc(currentConversationId).update({ title: newTitle });
    
    // Update UI
    conversationTitle.textContent = newTitle;
    
    // Update conversation list item title
    const items = document.querySelectorAll('.conversation-item');
    items.forEach(item => {
      if (item.dataset.id === currentConversationId) {
        const titleSpan = item.querySelector('.conversation-title');
        if (titleSpan) {
          titleSpan.textContent = newTitle;
          titleSpan.title = newTitle;
        }
      }
    });
    
    // Close rename mode
    renameConversationBtn.style.display = 'none';
  }

  // Delete conversation
  deleteConversationBtn.addEventListener('click', async () => {
    if (!currentConversationId) return;
    
    if (confirm('Are you sure you want to delete this conversation? All messages will be permanently removed.')) {
      await db.collection('users').doc(firebase.auth().currentUser.uid).collection('conversations')
        .doc(currentConversationId).delete();
      
      // If this was the current conversation, clear the chat
      currentConversationId = null;
      resetUI();
      await loadConversations(firebase.auth().currentUser.uid);
    }
  });

  // Close chat
  closeChatBtn.addEventListener('click', () => {
    currentConversationId = null;
    resetUI();
    loadConversations(firebase.auth().currentUser.uid);
  });

  // Show conversation menu (rename/delete)
  function showConversationMenu(e, conversationId) {
    e.stopPropagation();
    currentConversationId = conversationId;
    
    // Create menu
    const menu = document.createElement('div');
    menu.className = 'conversation-menu';
    menu.innerHTML = `
      <div class="menu-item" data-action="rename">Rename</div>
      <div class="menu-item" data-action="delete">Delete</div>
    `;
    
    document.body.appendChild(menu);
    
    // Position menu near cursor
    menu.style.left = `${e.pageX}px`;
    menu.style.top = `${e.pageY}px`;
    
    // Handle menu actions
    menu.querySelectorAll('.menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        menu.remove();
        
        if (action === 'rename') {
          renameConversationBtn.click();
        } else if (action === 'delete') {
          deleteConversationBtn.click();
        }
      });
    });
    
    // Close menu when clicking outside
    setTimeout(() => {
      document.addEventListener('click', closeMenuOnOutside);
    });
  }

  function closeMenuOnOutside(event) {
    const menu = document.querySelector('.conversation-menu');
    if (menu && !menu.contains(event.target)) {
      menu.remove();
      document.removeEventListener('click', closeMenuOnOutside);
    }
  }

  // Clear all conversations
  clearAllBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to clear all conversations? This cannot be undone.')) {
      const userId = firebase.auth().currentUser.uid;
      const conversationsRef = db.collection('users').doc(userId).collection('conversations');
      const snapshot = await conversationsRef.get();
      
      await Promise.all(snapshot.docs.map(doc => doc.ref.delete()));
      await loadConversations(userId);
    }
  });

  // ==========================================
  // SERVER COMMUNICATION
  // ==========================================

  // Send message via backend proxy
  async function sendMessageViaBackend(userId, conversationId, content) {
    const response = await fetch('/api/send-message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversationId,
        content,
        userId,
      }),
      credentials: 'include'
    });
    
    const data = await response.json();
    return data;
  }

  // Initial load
  loadConversations(firebase.auth().currentUser.uid).then(() => {
    // Ensure UI is in a consistent state
    if (!currentConversationId && document.querySelectorAll('.conversation-item').length > 0) {
      selectConversation(document.querySelectorAll('.conversation-item')[0].dataset.id);
    }
  });
});