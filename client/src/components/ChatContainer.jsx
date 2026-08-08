import React, { useContext, useEffect, useRef, useState } from 'react'
import assets, { messagesDummyData } from '../assets/assets'
import { formatMessageTime } from '../lib/utils';
import { ChatContext } from '../../context/ChatContext.jsx';
import { AuthContext } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ChatContainer = () => {

  const {messages, selectedUser, setSelectedUser, sendMessage, 
  getMessages, editMessage, deleteMessage } = useContext(ChatContext)

  const { authUser, onlineUsers } = useContext(AuthContext)

  const scrollEnd = useRef();

  const  [input, setInput] = useState('');
  const [editingMessage, setEditingMessage] = useState(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);

  const handleSendMessage = async (e) => {
      e.preventDefault();
      const trimmedInput = input.trim();
      if(trimmedInput === "") return null;

      if(editingMessage){
        const wasEdited = await editMessage(editingMessage._id, trimmedInput);
        if(wasEdited){
          setEditingMessage(null);
          setInput("");
        }
      }else{
        const wasSent = await sendMessage({text: trimmedInput});
        if(wasSent){
          setInput("");
        }
      }
  }

  //Handle sending an image
  const handleSendImage = async (e) => {
    const file = e.target.files[0];
    if(!file || !file.type.startsWith("image/")){
      toast.error("select an image file")
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      await sendMessage({image: reader.result})
      e.target.value = ""
    }

    reader.readAsDataURL(file)
  }

  const handleEditMessage = (message) => {
    if(message.image){
      toast.error("Image messages cannot be edited");
      return;
    }

    setEditingMessage(message);
    setInput(message.text || "");
    setOpenMessageMenuId(null);
  }

  const handleDeleteMessage = async (messageId) => {
    const shouldDelete = window.confirm("Delete this message?");
    if(!shouldDelete) return;

    await deleteMessage(messageId);
    setOpenMessageMenuId(null);

    if(editingMessage?._id === messageId){
      setEditingMessage(null);
      setInput("");
    }
  }

  const cancelEditing = () => {
    setEditingMessage(null);
    setInput("");
    setOpenMessageMenuId(null);
  }

  useEffect(()=>{
    if(selectedUser){
      getMessages(selectedUser._id);
    }
  },[selectedUser]);

  useEffect(()=>{
    setEditingMessage(null);
    setInput("");
    setOpenMessageMenuId(null);
  },[selectedUser]);

  useEffect(()=>{
    if(scrollEnd.current && messages){
      scrollEnd.current.scrollIntoView({behavior:"smooth"})
    }
  },[messages]);

  return selectedUser ? (
    <div className='flex h-full flex-col overflow-hidden relative backdrop-blur-lg'>
      {/* header */}
      <div className='flex items-center gap-3 py-3 mx-4 border-b border-stone-500'>
          <img src={selectedUser.profilePic || assets.avatar_icon} alt="" className='w-8 rounded-full' />
          <p className='flex-1 text-lg text-white flex items-center gap-2'>{selectedUser.fullName} 
            {onlineUsers.includes(selectedUser._id) && <span className='w-2 h-2 rounded-full bg-green-500'></span>}
          </p>

          <img onClick={() => setSelectedUser(null)} src={assets.arrow_icon} alt="" className='md:hidden max-w-7 ' />
          <img src={assets.help_icon} alt=""  className='max-md:hidden max-w-5'/>
      </div>


      {/* chat area */}
      <div className='flex-1 overflow-y-scroll p-3 pb-6'>
          {messages.map((msg, index) => (
            <div key={index} className= {`flex items-end gap-2 justify-end ${msg.senderId !== authUser._id && 'flex-row-reverse'}`}>
                <div className={`relative ${msg.senderId === authUser._id ? 'max-w-[75%]' : 'max-w-[75%]'}`}>
                  {msg.image ? (
                    <div className='relative mb-8'>
                      <img src={msg.image} alt="" className='max-w-57.5 border border-gray-700 rounded-lg overflow-hidden' />
                      {msg.senderId === authUser._id && (
                        <div className='absolute top-2 right-2'>
                          <button
                            type='button'
                            onClick={() => setOpenMessageMenuId(openMessageMenuId === msg._id ? null : msg._id)}
                            className='rounded-full bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-sm hover:bg-black/80'
                          >
                            ⋯
                          </button>
                          {openMessageMenuId === msg._id && (
                            <div className='absolute right-0 top-8 flex min-w-24 flex-col gap-1 rounded-lg bg-slate-900 px-2 py-2 text-xs text-white shadow-lg ring-1 ring-white/10 z-10'>
                              <button type='button' onClick={() => handleDeleteMessage(msg._id)} className='rounded px-2 py-1 text-left hover:bg-white/10'>Delete</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className='relative mb-8'>
                      <p className={`p-2 md:text-sm font-light rounded-lg break-all ${msg.senderId === authUser._id ? 'bg-violet-500 text-white rounded-br-none' : 'bg-slate-200 text-slate-900 rounded-bl-none'}`}>
                        {msg.text}
                      </p>
                      {msg.senderId === authUser._id && (
                        <div className='absolute -top-8 right-0'>
                          <button
                            type='button'
                            onClick={() => setOpenMessageMenuId(openMessageMenuId === msg._id ? null : msg._id)}
                            className='rounded-full bg-black/60 px-2 py-1 text-xs text-white backdrop-blur-sm hover:bg-black/80'
                          >
                            ⋯
                          </button>
                          {openMessageMenuId === msg._id && (
                            <div className='absolute right-0 top-8 flex min-w-24 flex-col gap-1 rounded-lg bg-slate-900 px-2 py-2 text-xs text-white shadow-lg ring-1 ring-white/10 z-10'>
                              <button type='button' onClick={() => handleEditMessage(msg)} className='rounded px-2 py-1 text-left hover:bg-white/10'>Edit</button>
                              <button type='button' onClick={() => handleDeleteMessage(msg._id)} className='rounded px-2 py-1 text-left hover:bg-white/10'>Delete</button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className='text-center text-sm'>
                    <img src={msg.senderId === authUser._id ? authUser?.profilePic || assets.avatar_icon :  selectedUser?.profilePic || assets.avatar_icon} alt="" className='w-7 rounded-full' />
                    <p className='text-gray-500'>{formatMessageTime(msg.createdAt) }</p>
                </div>
            </div>
          ))}

          <div ref={scrollEnd}>
          </div>
      </div>

          {/* bottom area */}
          <div className='shrink-0 flex items-center gap-3 p-3'>
              <div className='flex-1 flex items-center bg-gray-100/12 px-3 rounded-full'>
                <input onChange={(e) => setInput(e.target.value)} value={input} type="text" onKeyDown={(e) => e.key === "Enter" ? handleSendMessage(e) : null} placeholder={editingMessage ? 'Edit message' : 'Send a message'} className='flex-1 text-sm p-3 border-none rounded-lg outline-none text-white placeholder-gray-400'/>
                <input onChange={handleSendImage} type="file" id='image' accept='image/png, image/jpeg' hidden />
                <label htmlFor="image">
                  <img src={assets.gallery_icon} alt="" className='w-5 mr-2 cursor-pointer' />
                </label>
              </div>

              {editingMessage ? (
                <button onClick={cancelEditing} className='text-sm text-gray-300 hover:text-white'>Cancel</button>
              ) : null}

              <img onClick={handleSendMessage} src={assets.send_button} alt="" className='w-7 cursor-pointer' />
          </div>
    </div>
  ): (
    <div className='flex flex-col items-center justify-center gap-2 text-gray-500 bg-white/10 max-md:hidden'>
      <img src={assets.logo_icon} alt="" className='max-w-16' />
      <p className='text-lg font-medium text-white'>Chat anytime, anywhere</p>
    </div>
  )
}

export default ChatContainer
