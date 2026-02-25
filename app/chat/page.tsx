'use client';
import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export default function ChatPage() {
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [messageInput, setMessageInput] = useState("");
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [isInfoOpen, setIsInfoOpen] = useState(false); // Mobile Drawer State
  
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const tickets = [
    { id: '1234', status: 'Open', preview: 'Salamat po sa tulong...', category: 'Technical Issue', date: 'Feb 23, 2026' },
    { id: '1235', status: 'Resolved', preview: 'Maraming salamat...', category: 'Account Access', date: 'Feb 20, 2026' },
    { id: '1236', status: 'Pending', preview: 'Naghihintay pa rin ako...', category: 'Feedback', date: 'Feb 15, 2026' },
  ];

  useEffect(() => {
    socketRef.current = io();
    socketRef.current.on("receive_message", (data) => {
      setChatHistory((prev) => [...prev, data]);
    });
    return () => { socketRef.current?.disconnect(); };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const selectTicket = (ticket: any) => {
    setSelectedTicket(ticket);
    setChatHistory([]); 
    setIsInfoOpen(false); // Auto-close drawer when changing tickets
    socketRef.current?.emit("join_ticket", ticket.id);
  };

  const handleSend = () => {
    if (messageInput.trim() && selectedTicket) {
      const payload = {
        ticketId: selectedTicket.id,
        sender: "You",
        message: messageInput,
      };
      socketRef.current?.emit("send_message", payload);
      setMessageInput("");
    }
  };

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden text-slate-900">
      
      {/* 1. SIDEBAR - Mobile Responsive Ticket List */}
      <div className={`${selectedTicket ? 'hidden md:flex' : 'flex'} w-full md:w-80 bg-white border-r border-amber-200 flex-col shadow-sm flex-shrink-0`}>
        <div className="p-4 border-b border-amber-200 bg-green-700 text-white">
          <h1 className="font-bold text-lg">My Tickets</h1>
          <p className="text-[10px] text-green-200 uppercase tracking-widest">Support History</p>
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
              <p className="text-xs text-slate-500 truncate">{ticket.preview}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. MAIN CHAT & INFO WRAPPER */}
      <div className={`${!selectedTicket ? 'hidden md:flex' : 'flex'} flex-1 h-full overflow-hidden relative`}>
        
        {/* CHAT WINDOW */}
        <div className="flex-1 flex flex-col bg-white h-full min-w-0">
          {selectedTicket ? (
            <>
              <div className="p-4 border-b border-amber-200 shadow-sm flex justify-between items-center bg-white z-10">
                <div className="flex items-center gap-2">
                  <button onClick={() => setSelectedTicket(null)} className="md:hidden p-1 text-green-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <h2 className="font-bold text-sm md:text-base truncate">Ticket #{selectedTicket.id}</h2>
                </div>

                {/* INFO BUTTON (Mobile Only) */}
                <button onClick={() => setIsInfoOpen(true)} className="xl:hidden p-2 text-green-600 hover:bg-green-50 rounded-full">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </button>
              </div>
              
              <div className="flex-1 p-4 md:p-6 overflow-y-auto bg-white space-y-4">
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.sender === "You" ? "justify-end" : "justify-start"}`}>
                    <div className={`p-3 rounded-2xl shadow-sm max-w-[85%] md:max-w-md text-sm ${
                      msg.sender === "You" ? "bg-green-600 text-white rounded-tr-none" : "bg-white border border-amber-200 text-slate-900 rounded-tl-none"
                    }`}>
                      <p className="font-bold text-[9px] mb-1 opacity-70 uppercase">{msg.sender}</p>
                      {msg.message}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-amber-200 bg-white">
                <div className="flex gap-2 bg-amber-50 p-2 rounded-xl border border-amber-200 focus-within:border-green-400">
                  <input 
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type your message..." 
                    className="flex-1 bg-transparent px-3 py-2 text-sm focus:outline-none"
                  />
                  <button onClick={handleSend} className="bg-green-600 text-white px-5 py-2 rounded-lg font-bold text-[10px] uppercase hover:bg-green-700 transition">
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-white italic text-sm">
              Select a ticket to start chatting
            </div>
          )}
        </div>

        {/* 3. RIGHT SIDEBAR - Responsive Ticket Details */}
        {selectedTicket && (
          <>
            {/* Mobile Backdrop */}
            {isInfoOpen && (
              <div className="fixed inset-0 bg-black/40 z-[50] xl:hidden backdrop-blur-sm" onClick={() => setIsInfoOpen(false)} />
            )}

            <div className={`
              /* Mobile Drawer */
              fixed right-0 top-0 h-full w-[280px] bg-white z-[60] transition-transform duration-300 ease-in-out shadow-2xl
              ${isInfoOpen ? 'translate-x-0' : 'translate-x-full'}
              /* Desktop Static Sidebar */
              xl:static xl:translate-x-0 xl:flex xl:flex-col xl:w-72 xl:border-l xl:border-amber-200 xl:bg-white xl:shadow-none
            `}>
              <div className="p-6 h-full overflow-y-auto">
                <div className="flex justify-between items-center mb-6 xl:hidden">
                  <h3 className="font-bold text-xs text-gray-400 uppercase tracking-widest">Ticket Information</h3>
                  <button onClick={() => setIsInfoOpen(false)} className="text-gray-400 p-1">✕</button>
                </div>

                <h3 className="hidden xl:block font-bold text-xs mb-6 text-gray-400 uppercase tracking-widest">Ticket Information</h3>
                
                <div className="space-y-6">
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Category</p>
                    <p className="text-sm font-semibold text-slate-700 mt-1">{selectedTicket.category}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Date Created</p>
                    <p className="text-sm font-medium text-slate-700 mt-1">{selectedTicket.date}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-gray-400 font-bold tracking-wider mb-2">Current Status</p>
                    <span className={`px-3 py-1 rounded text-[10px] font-bold uppercase tracking-tighter ${
                      selectedTicket.status === 'Open' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {selectedTicket.status}
                    </span>
                  </div>

                  <hr className="border-amber-200" />

                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="text-[11px] text-green-700 leading-relaxed font-medium">
                      Admin usually responds within 24 hours.
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-amber-200">
                  <button className="w-full text-center text-[10px] text-red-500 font-bold hover:underline uppercase tracking-widest">
                    Report an Issue
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}