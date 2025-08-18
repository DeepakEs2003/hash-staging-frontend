import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { useUser } from '@clerk/clerk-expo';
import { medicationService } from '../../services/medication-service';
import { Medication } from '../../types/analysis';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface ChatHistory {
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatScreen() {
  const { user } = useUser();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hello! I\'m your AI health assistant. I can help you with nutrition questions and medication-food interactions. How can I assist you today?',
      isUser: false,
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isScrollAtBottom, setIsScrollAtBottom] = useState(true);
  const [inputBarHeight, setInputBarHeight] = useState(0);
  const [currentScrollY, setCurrentScrollY] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [hasKeyboardBeenUsed, setHasKeyboardBeenUsed] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const keyboardShowListener = Keyboard.addListener(showEvent, (e) => {
      setKeyboardVisible(true);
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
      setHasKeyboardBeenUsed(true);
      
      // Maintain scroll position to keep AI responses visible
      setTimeout(() => {
        if (scrollViewRef.current && !isScrollAtBottom) {
          // Scroll to position that hides the header and shows content properly
          const targetScrollY = headerHeight + 35; // Scroll to just below header with small padding
          scrollViewRef.current.scrollTo({ 
            y: targetScrollY,
            animated: true 
          });
        }
      }, 200); // Increased delay for better timing
    });
    
    const keyboardHideListener = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });

    return () => {
      keyboardShowListener.remove();
      keyboardHideListener.remove();
    };
  }, [isScrollAtBottom, currentScrollY]);

  const fetchUserMedications = async (): Promise<Medication[]> => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      return [];
    }
    
    try {
      const medications = await medicationService.getMedications(user.primaryEmailAddress.emailAddress);
      return medications;
    } catch (error) {
      console.error('Error fetching medications:', error);
      return [];
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    // Clear chat and reset to initial message
    setMessages([
      {
        id: '1',
        text: 'Hello! I\'m your AI health assistant. I can help you with nutrition questions and medication-food interactions. How can I assist you today?',
        isUser: false,
        timestamp: new Date(),
      },
    ]);
    setInputText('');
    setRefreshing(false);
  };

  const sendMessage = async () => {
    if (inputText.trim() && !isLoading) {
      // Close the keyboard so the user can view the streaming response
      Keyboard.dismiss();
      const userMessage: Message = {
        id: Date.now().toString(),
        text: inputText.trim(),
        isUser: true,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, userMessage]);
      setInputText('');
      setIsLoading(true);
      
      try {
        // Fetch user medications
        const medications = await fetchUserMedications();
        
        // Prepare chat history for API
        const chatHistory: ChatHistory[] = messages
          .filter(msg => msg.id !== '1') // Exclude initial greeting
          .map(msg => ({
            role: msg.isUser ? 'user' : 'assistant',
            content: msg.text,
          }));
        
        // Create medication warning string if medications exist
        let medicationWarning = '';
        if (medications.length > 0) {
          const medicationList = medications.map(med => 
            `${med.name} ${med.dosage} ${med.frequency}`
          ).join(', ');
          medicationWarning = `User is taking: ${medicationList}`;
        }
        
        // Create initial bot message for streaming
        const botMessageId = (Date.now() + 1).toString();
        const initialBotMessage: Message = {
          id: botMessageId,
          text: '●', // Add a placeholder to maintain width during streaming
          isUser: false,
          timestamp: new Date(),
        };
        
        setMessages(prev => [...prev, initialBotMessage]);
        
        // Small delay to ensure the bubble renders with proper width
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // Handle streaming response using XMLHttpRequest for true streaming
        console.log('Using XMLHttpRequest for real-time streaming');
        
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          let accumulatedText = '';
          let processedLength = 0; // Track how much we've already processed
          
          xhr.open('POST', 'https://hash-backend-eight.vercel.app/api/chat');
          xhr.setRequestHeader('Content-Type', 'application/json');
          
          // Handle streaming data as it arrives
          xhr.onprogress = (event) => {
            if (xhr.readyState === 3) { // LOADING state
              const newData = xhr.responseText;
              
              // Only process the new part of the response
              const newChunk = newData.substring(processedLength);
              processedLength = newData.length;
              
              console.log('New chunk received, length:', newChunk.length);
              
              // Process the new chunk line by line
              const lines = newChunk.split('\n');
              
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6).trim();
                  
                  if (data === '[DONE]') {
                    console.log('Stream completed');
                    return;
                  }
                  
                  if (data) {
                    try {
                      const parsed = JSON.parse(data);
                      if (parsed.text) {
                        accumulatedText += parsed.text;
                        console.log('Received text chunk:', parsed.text, 'Total so far:', accumulatedText);
                        
                        // Update the message with accumulated text immediately, removing placeholder
                        const displayText = accumulatedText.replace(/^●/, '');
                        setMessages(prev => 
                          prev.map(msg => 
                            msg.id === botMessageId 
                              ? { ...msg, text: displayText }
                              : msg
                          )
                        );
                      }
                    } catch (e) {
                      console.error('Error parsing streaming data:', e, 'Data:', data);
                    }
                  }
                }
              }
            }
          };
          
          xhr.onload = () => {
            if (xhr.status === 200) {
              console.log('Stream completed successfully');
              // Remove placeholder if it's still there
              const finalText = accumulatedText.replace(/^●/, '');
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === botMessageId 
                    ? { ...msg, text: finalText }
                    : msg
                )
              );
              resolve(accumulatedText);
            } else {
              reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
            }
          };
          
          xhr.onerror = () => {
            // Remove placeholder on error
            setMessages(prev => 
              prev.map(msg => 
                msg.id === botMessageId 
                  ? { ...msg, text: 'Sorry, I encountered an error. Please try again.' }
                  : msg
              )
            );
            reject(new Error('Network error occurred'));
          };
          
          // Send the request
          xhr.send(JSON.stringify({
            message: inputText.trim(),
            history: chatHistory,
            medicationWarning: medicationWarning,
            medications: medications,
          }));
        });
        
      } catch (error) {
        console.error('Chat API Error:', error);
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: 'Sorry, I encountered an error. Please try again.',
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 80}
      >
        {/* Header */}
        <View 
          style={styles.header}
          onLayout={(event) => {
            const { height } = event.nativeEvent.layout;
            setHeaderHeight(height);
          }}
        >
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Health Assistant</Text>
            <View style={styles.titleUnderline} />
          </View>
        </View>

        {/* Messages */}
        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.messagesContent, { paddingBottom: (keyboardVisible ? keyboardHeight * 0.3 : 0) + inputBarHeight + 20 }]}
          onContentSizeChange={() => {
            // Only auto-scroll if user was already at bottom
            if (isScrollAtBottom) {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }
          }}
          onScroll={(event) => {
            const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
            const distanceFromBottom = contentSize.height - (contentOffset.y + layoutMeasurement.height);
            setIsScrollAtBottom(distanceFromBottom < 50); // Increased threshold for better UX
            setCurrentScrollY(contentOffset.y); // Track current scroll position
          }}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#2A9D8F']}
              tintColor="#2A9D8F"
            />
          }
          maintainVisibleContentPosition={{
            minIndexForVisible: Math.max(0, messages.length - 3), // Keep last 3 messages visible
            autoscrollToTopThreshold: 100,
          }}
        >
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageContainer,
                message.isUser ? styles.userMessage : styles.botMessage,
              ]}
            >
              <View
                style={[
                  styles.messageBubble,
                  message.isUser ? styles.userBubble : styles.botBubble,
                ]}
              >
                {message.isUser ? (
                  <Text
                    style={[
                      styles.messageText,
                      styles.userText,
                    ]}
                  >
                    {message.text}
                  </Text>
                ) : (
                  <View style={styles.markdownContainer}>
                    <Markdown
                      style={{
                        body: styles.messageText,
                        text: styles.botText,
                        paragraph: styles.botText,
                        strong: { ...styles.botText, fontWeight: 'bold' },
                        em: { ...styles.botText, fontStyle: 'italic' },
                        code: { 
                          backgroundColor: '#F0F0F0', 
                          paddingHorizontal: 8, 
                          paddingVertical: 4, 
                          borderRadius: 4,
                          fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                          fontSize: 14,
                        },
                        code_block: { 
                          backgroundColor: '#F0F0F0', 
                          padding: 12, 
                          borderRadius: 8,
                          fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                          fontSize: 14,
                          marginVertical: 8,
                        },
                        bullet_list: { marginVertical: 4 },
                        ordered_list: { marginVertical: 4 },
                        list_item: { marginVertical: 2 },
                      }}
                    >
                      {message.text}
                    </Markdown>
                  </View>
                )}
                <Text style={styles.timestamp}>
                  {formatTime(message.timestamp)}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Input */}
        <View style={[
          styles.inputContainer, 
          { 
            paddingBottom: keyboardVisible 
              ? (Platform.OS === 'ios' ? 0 : 0) 
              : (Platform.OS === 'ios' ? 30 : (hasKeyboardBeenUsed ? 10 : 90)) 
          }
        ]}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Type your message..."
              placeholderTextColor="#999999"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#2A9D8F" />
              ) : (
                <Ionicons
                  name="send"
                  size={20}
                  color={inputText.trim() ? '#2A9D8F' : '#CCCCCC'}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  headerContent: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2A9D8F',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  titleUnderline: {
    width: 40,
    height: 3,
    backgroundColor: '#2A9D8F',
    borderRadius: 2,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 12,
    flexDirection: 'row',
  },
  userMessage: {
    justifyContent: 'flex-end',
  },
  botMessage: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '90%', // Adjusted to 90% width of the screen
    minWidth: 60, // Ensure minimum width for stability
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    position: 'relative',
  },
  userBubble: {
    backgroundColor: '#F2F2F2', // Light-gray bubble similar to screenshot
    alignSelf: 'flex-end',
    borderRadius: 16,
  },
  botBubble: {
    backgroundColor: 'transparent', // No bubble for assistant messages
    borderWidth: 0,
    alignSelf: 'flex-start',
    width: '100%', // Occupy full width
    maxWidth: '100%', // Override parent maxWidth
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    flexShrink: 1, // Allow text to shrink if needed
  },
  userText: {
    color: '#000000', // Dark text inside light bubble
  },
  botText: {
    color: '#000000', // Dark text, no bubble
  },
  timestamp: {
    fontSize: 11,
    color: '#999999',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    marginBottom: Platform.OS === 'ios' ? 80 : 0, // Reduced Android bottom margin
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: Platform.OS === 'ios' ? 'center' : 'flex-end',
    backgroundColor: '#F8F9FA',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 6 : 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#524500',
    maxHeight: 100,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  sendButtonDisabled: {
    backgroundColor: '#F8F9FA',
  },
  markdownContainer: {
    flex: 1, // Allow Markdown component to take available space
    width: '100%', // Ensure full width is maintained
  },
}); 