'use client';
import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

// Interface para sa Ticket para kasama ang User at Department details
interface Ticket {
  id: string;
  user: string;
  status: string;
  department: string;
  category: string;
  date: string;
  preview: string;
}

export default function AdminChatPage() {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false); // Para sa Right Sidebar/Drawer
  
  // Typing Indicator States
  const [isOpponentTyping, setIsOpponentTyping] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Dito mo ilalagay yung kumpletong details ng tickets mo
  const tickets: Ticket[] = [
    { id: '1234', user: 'Prof. Juan Dela Cruz', status: 'Open', department: 'College of Engineering', category: 'Technical Issue', date: 'Feb 23, 2026', preview: 'Salamat po sa tulong...' },
    { id: '1235', user: 'Prof. Maria Clara', status: 'Resolved', department: 'College of Arts & Sciences', category: 'Account Access', date: 'Feb 20, 2026', preview: 'Maraming salamat...' },
    { id: '1236', user: 'Prof. Jose Rizal', status: 'Pending', department: 'College of Education', category: 'Feedback', date: 'Feb 15, 2026', preview: 'Naghihintay pa rin ako...' },
  ];

  useEffect(() => {
    // Initialize connection
    socketRef.current = io("http://localhost:3000");

    const socket = socketRef.current;

    socket.on("receive_message", (data) => {
      setChatHistory((prev) => [...prev, data]);
    });

    socket.on("load_history", (historyFromDB) => {
      setChatHistory(historyFromDB);
    });

    socket.on("db_update", (latestData) => {
      console.log("Database synced:", latestData);
    });

    // Makinig sa typing event mula sa server
    socket.on("display_typing", (data) => {
      if (data.typing) {
        setIsOpponentTyping(true);
      } else {
        setIsOpponentTyping(false);
      }
    });

    // 1. MAKINIG SA DELETE EVENT
    socket.on("message_deleted", (deletedId) => {
      setChatHistory((prev) => 
        prev.filter((msg) => String(msg.id) !== String(deletedId))
      );
    });

    // CLEANUP: I-off ang listeners para iwas duplicate triggers
    return () => { 
      socket.off("receive_message");
      socket.off("load_history");
      socket.off("display_typing");
      socket.off("message_deleted");
      socket.off("db_update");
      socket.disconnect(); 
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isOpponentTyping]); 

  const selectTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setChatHistory([]); 
    setIsProfileOpen(false); 
    setIsOpponentTyping(false); 
    
    if (socketRef.current) {
        socketRef.current.emit("join_ticket", ticket.id);
        socketRef.current.emit("get_history", ticket.id); 
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMessageInput(value);

    if (socketRef.current && selectedTicket) {
      socketRef.current.emit("typing", {
        ticketId: selectedTicket.id,
        typing: value.length > 0,
      });
    }
  };

  const handleSend = () => {
    if (messageInput.trim() && selectedTicket) {
      const payload = {
        ticketId: selectedTicket.id,
        sender: "Support Admin",
        message: messageInput,
      };
      
      socketRef.current?.emit("send_message", payload);
      
      // I-reset ang typing indicator pagka-send
      socketRef.current?.emit("typing", {
        ticketId: selectedTicket.id,
        typing: false,
      });

      setMessageInput("");
    }
  };

  // 2. FUNCTION PARA MAG-DELETE NG MESSAGE
  const deleteMessage = (messageId: any) => {
    if (!messageId) return;

    if (window.confirm("Are you sure you want to delete this message?")) {
      socketRef.current?.emit("delete_message", {
        messageId: messageId,
        ticketId: selectedTicket?.id
      });
    }
  };

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden text-slate-900">
      
      {/* 1. LEFT SIDEBAR - Ticket List */}
      <div className={`${selectedTicket ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-white border-r border-amber-200 flex-col shadow-sm flex-shrink-0`}>
        <div className="p-4 border-b border-amber-200 bg-green-700 text-white">
          <h1 className="font-bold text-lg">Admin Support</h1>
          <p className="text-[10px] text-green-200 uppercase tracking-widest">Manage Tickets</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {tickets.map((ticket) => (
            <div 
              key={ticket.id} 
              onClick={() => selectTicket(ticket)}
              className={`p-4 border-b border-amber-100 cursor-pointer transition-colors ${
                selectedTicket?.id === ticket.id ? 'bg-green-50 border-l-4 border-l-green-600' : 'hover:bg-green-50'
              }`}
            >
              <div className="flex justify-between items-center mb-1">
                <p className="font-bold text-sm">#{ticket.id}</p>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                  ticket.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>{ticket.status}</span>
              </div>
              <p className="text-sm font-medium">{ticket.user}</p>
              <p className="text-[11px] text-slate-400 truncate">{ticket.department}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. MAIN CHAT AREA */}
      <div className={`${!selectedTicket ? 'hidden md:flex' : 'flex'} flex-1 h-full overflow-hidden relative`}>
        <div className="flex-1 flex flex-col bg-white h-full min-w-0">
          {selectedTicket ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-amber-200 shadow-sm flex justify-between items-center bg-white z-10">
                <div className="flex items-center gap-2">
                  <button onClick={() => setSelectedTicket(null)} className="md:hidden p-1 text-green-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <h2 className="font-bold text-sm md:text-base truncate">{selectedTicket.user}</h2>
                </div>
                <button onClick={() => setIsProfileOpen(true)} className="lg:hidden p-2 text-green-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </button>
              </div>
              
              {/* Chat Messages */}
              <div className="flex-1 p-4 md:p-6 overflow-y-auto bg-white space-y-4">
                {chatHistory.map((msg) => (
                  <div key={msg.id} className={`flex group items-center ${msg.sender === "Support Admin" ? "justify-end gap-2" : "justify-start"}`}>
                    
                    {/* 🗑️ DELETE ICON */}
                    {msg.sender === "Support Admin" && (
                        <button 
                          onClick={() => deleteMessage(msg.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full"
                          title="Delete message"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                    )}

                    <div className="flex flex-col max-w-[85%] md:max-w-md">
                      <div className={`p-3 rounded-2xl shadow-sm text-sm relative ${
                        msg.sender === "Support Admin" ? "bg-green-600 text-white rounded-tr-none" : "bg-white border border-amber-200 text-slate-900 rounded-tl-none"
                      }`}>
                        <p className={`font-bold text-[9px] mb-1 uppercase opacity-70 ${msg.sender === "Support Admin" ? "text-green-100" : "text-green-700"}`}>
                          {msg.sender === "Support Admin" ? "Support Admin" : selectedTicket.user}
                        </p>
                        {msg.message}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Typing Indicator Bubble */}
                {isOpponentTyping && (
                  <div className="flex justify-start mb-4">
                    <div className="bg-amber-50 border border-amber-100 text-slate-500 text-[10px] px-3 py-1.5 rounded-full italic animate-pulse flex items-center gap-2">
                      <div className="flex gap-1">
                        <span className="w-1 h-1 bg-green-600 rounded-full animate-bounce"></span>
                        <span className="w-1 h-1 bg-green-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1 h-1 bg-green-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                      {selectedTicket.user} is typing...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-amber-200 bg-white">
                <div className="flex gap-2 bg-amber-50 p-2 rounded-xl border border-amber-200 focus-within:border-green-400">
                  <input 
                    value={messageInput}
                    onChange={handleTyping}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type your reply..." 
                    className="flex-1 bg-transparent px-3 py-2 text-sm focus:outline-none"
                  />
                  <button onClick={handleSend} className="bg-green-600 text-white px-5 py-2 rounded-lg font-bold text-[10px] uppercase hover:bg-green-700 transition">
                    Reply
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-white italic text-sm">
              Select a ticket to start managing support
            </div>
          )}
        </div>

        {/* 3. RIGHT SIDEBAR */}
        {selectedTicket && (
          <>
            {isProfileOpen && (
              <div className="fixed inset-0 bg-black/30 z-[50] lg:hidden" onClick={() => setIsProfileOpen(false)} />
            )}
            
            <div className={`
              fixed right-0 top-0 h-full w-72 bg-white z-[60] transition-transform duration-300 shadow-2xl
              ${isProfileOpen ? 'translate-x-0' : 'translate-x-full'}
              lg:static lg:translate-x-0 lg:flex lg:flex-col lg:border-l lg:border-amber-200 lg:bg-white lg:z-0
            `}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-6 lg:hidden">
                  <span className="font-bold text-gray-400 text-xs uppercase tracking-widest">Details</span>
                  <button onClick={() => setIsProfileOpen(false)} className="text-gray-400">✕</button>
                </div>
                
                <div className="flex flex-col items-center mb-6 mt-4 lg:mt-0">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-200 mb-3">
                    <span className="text-2xl font-bold text-green-600">{selectedTicket.user.charAt(0)}</span>
                  </div>
                  <p className="font-bold text-lg text-slate-800 text-center">{selectedTicket.user}</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Department</p>
                    <p className="text-sm font-medium text-slate-700">{selectedTicket.department}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Ticket ID</p>
                    <p className="text-sm font-medium text-green-600 font-mono">#{selectedTicket.id}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Category</p>
                    <p className="text-sm font-medium text-slate-700">{selectedTicket.category}</p>
                  </div>
                  <hr className="border-amber-100" />
                  <p className="text-[10px] text-slate-400 italic text-center">Ticket created on {selectedTicket.date}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}