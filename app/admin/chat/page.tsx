'use client';

import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

let socket: Socket;

interface Ticket {
  id: string;
  user: string;
  status: string;
  department: string;
}

interface Message {
  ticketId: string;
  sender: string;
  message: string;
}

export default function AdminChatPage() {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [typingStatus, setTypingStatus] = useState(""); 
  const [isProfileOpen, setIsProfileOpen] = useState(false); 
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    socket = io();
    socket.on("receive_message", (data: Message) => {
      setChatHistory((prev) => [...prev, data]);
    });
    socket.on("display_typing", (data) => {
      if (data.isTyping) {
        setTypingStatus(`${data.sender} is typing...`);
      } else {
        setTypingStatus("");
      }
    });
    return () => { socket.disconnect(); };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const handleSelectTicket = (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setChatHistory([]); 
    setTypingStatus(""); 
    setIsProfileOpen(false); 
    socket.emit("join_ticket", ticket.id);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageInput(e.target.value);
    if (selectedTicket) {
      socket.emit("typing", {
        ticketId: selectedTicket.id,
        sender: "Support Admin",
        isTyping: e.target.value.length > 0,
      });
    }
  };

  const handleSend = () => {
    if (messageInput.trim() && selectedTicket) {
      const payload: Message = {
        ticketId: selectedTicket.id,
        sender: "Support Admin",
        message: messageInput,
      };
      socket.emit("send_message", payload);
      socket.emit("typing", { ticketId: selectedTicket.id, isTyping: false });
      setMessageInput("");
    }
  };

  const tickets: Ticket[] = [
    { id: '1234', user: 'Prof. Juan Dela Cruz', status: 'Urgent', department: 'College of Engineering' },
    { id: '1235', user: 'Prof. Maria Clara', status: 'New', department: 'College of Arts & Sciences' },
    { id: '1236', user: 'Prof. Jose Rizal', status: 'Pending', department: 'College of Education' },
  ];

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden text-slate-900">
      
      {/* 1. LEFT SIDEBAR */}
      <div className={`${selectedTicket ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-white border-r border-amber-200 flex-col shadow-sm flex-shrink-0`}>
        <div className="p-4 border-b border-amber-200 bg-green-700 text-white">
          <h1 className="font-bold text-lg">Admin Support</h1>
          <p className="text-xs text-green-200">Manage all incoming tickets</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {tickets.map((ticket) => (
            <div 
              key={ticket.id}
              onClick={() => handleSelectTicket(ticket)}
              className={`p-4 border-b border-amber-100 cursor-pointer transition-colors ${
                selectedTicket?.id === ticket.id ? 'bg-green-50 border-l-4 border-l-green-600' : 'hover:bg-green-50'
              }`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-sm">#{ticket.id}</span>
              </div>
              <p className="text-sm font-medium">{ticket.user}</p>
              <p className="text-[11px] text-gray-500 mt-1">{ticket.department}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. MAIN CHAT & RIGHT SIDEBAR WRAPPER */}
      {/* Ginamit ang flex-1 dito para hindi sila mag-overflow pababa sa Desktop */}
      <div className={`${!selectedTicket ? 'hidden md:flex' : 'flex'} flex-1 h-full overflow-hidden relative`}>
        
        {/* CHAT WINDOW */}
        <div className="flex-1 flex flex-col bg-white h-full min-w-0">
          {selectedTicket ? (
            <>
              <div className="p-4 border-b border-amber-200 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-2">
                  <button onClick={() => setSelectedTicket(null)} className="md:hidden p-2 text-green-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <h2 className="font-bold text-gray-800">{selectedTicket.user}</h2>
                </div>
                {/* INFO ICON para sa mobile drawer */}
                <button onClick={() => setIsProfileOpen(true)} className="lg:hidden p-2 text-green-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </button>
              </div>

              <div className="flex-1 p-4 md:p-6 overflow-y-auto bg-white space-y-4">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.sender === "Support Admin" ? "justify-end" : "justify-start"}`}>
                    <div className={`p-3 rounded-lg shadow-sm max-w-[85%] md:max-w-md text-sm ${
                      msg.sender === "Support Admin" ? "bg-green-600 text-white" : "bg-white border border-amber-200 text-slate-900"
                    }`}>
                      <p className={`font-bold text-[10px] mb-1 ${msg.sender === "Support Admin" ? "text-green-200" : "text-green-600"}`}>
                        {msg.sender === "Support Admin" ? "Support Admin" : selectedTicket.user}
                      </p>
                      {msg.message}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-amber-200 bg-white">
                <div className="flex gap-2 bg-amber-50 p-2 rounded-xl border border-amber-200">
                  <input 
                    type="text"
                    value={messageInput}
                    onChange={handleInputChange}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type a reply..." 
                    className="flex-1 bg-transparent px-3 py-2 text-sm focus:outline-none text-slate-900"
                  />
                  <button onClick={handleSend} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition">Reply</button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">Select a ticket</div>
          )}
        </div>

        {/* 3. RIGHT SIDEBAR (Fixed for Desktop, Slide-in for Mobile) */}
        {selectedTicket && (
          <>
            {/* Backdrop for Mobile */}
            {isProfileOpen && (
              <div className="fixed inset-0 bg-black/30 z-[50] lg:hidden" onClick={() => setIsProfileOpen(false)} />
            )}
            
            <div className={`
              /* Mobile Drawer */
              fixed right-0 top-0 h-full w-72 bg-white z-[60] transition-transform duration-300 shadow-2xl
              ${isProfileOpen ? 'translate-x-0' : 'translate-x-full'}
              /* Desktop Static Sidebar */
              lg:static lg:translate-x-0 lg:flex lg:flex-col lg:border-l lg:border-amber-200 lg:bg-white lg:z-0
            `}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-6 lg:hidden">
                  <span className="font-bold text-gray-400 text-xs">DETAILS</span>
                  <button onClick={() => setIsProfileOpen(false)} className="text-gray-400">✕</button>
                </div>
                
                <div className="flex flex-col items-center mb-6">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-200 mb-3">
                    <span className="text-2xl font-bold text-green-600">{selectedTicket.user.charAt(0)}</span>
                  </div>
                  <p className="font-bold text-lg text-slate-800">{selectedTicket.user}</p>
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
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
  
}