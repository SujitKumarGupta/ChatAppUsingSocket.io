import { createContext, use, useContext, useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.jsx";
import toast from "react-hot-toast";

export const ChatContext = createContext();

export const ChatProvider = ({children}) => {

    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [unseenMessages, setUnseenMessages] = useState({});

    const {socket, axios} = useContext(AuthContext);

    //Function to get all users for sidebar
    const getUsers = async () => {
        try {
          const {data} =   await axios.get("/api/messages/users");
            if(data.success) {
                setUsers(data.users)
                setUnseenMessages(data.unseenMessages);
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    //Function to get messages for selected user
    const getMessages = async (userId) => {
        try {
            const {data} = await axios.get(`/api/messages/${userId}`)
            if(data.success){
                setMessages(data.messages)
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    //Function to send message to the selected user
    const sendMessage = async (messageData) => {
        try {
            const{data} = await axios.post(`api/messages/send/${selectedUser._id}`, messageData);
            if(data.success){
                setMessages((prevMessages) => [...prevMessages, data.newMessage])
                return true;
            }else{
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message)
        }

        return false;
    }

    //Function to edit a sent message
    const editMessage = async (messageId, text) => {
        try {
            const {data} = await axios.put(`/api/messages/edit/${messageId}`, {text});
            if(data.success){
                setMessages((prevMessages) => prevMessages.map((message) => (
                    message._id === messageId ? data.message : message
                )));
                return true;
            }else{
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message);
        }

        return false;
    }

    //Function to delete a sent message
    const deleteMessage = async (messageId) => {
        try {
            const {data} = await axios.delete(`/api/messages/delete/${messageId}`);
            if(data.success){
                setMessages((prevMessages) => prevMessages.filter((message) => message._id !== messageId));
                return true;
            }else{
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message);
        }

        return false;
    }

    //Function to subscribe to messages for selected user
    const subscribeToMessages = async () => {
        if(!socket) return;
        socket.on("newMessage", (newMessage) => {
            if(selectedUser && newMessage.senderId === selectedUser._id){
                newMessage.seen = true;
                setMessages((prevMessages) => [...prevMessages, newMessage]);
                axios.put(`/api/messages/mark/${newMessage._id}`);
            }else{
                setUnseenMessages((prevUnseenMessages) => ({
                    ...prevUnseenMessages, [newMessage.senderId] : prevUnseenMessages[newMessage.senderId] ? prevUnseenMessages[newMessage.senderId] + 1 : 1
                }))
            }
        })

        socket.on("messageUpdated", (updatedMessage) => {
            if(selectedUser && (updatedMessage.senderId?.toString() === selectedUser._id.toString() || updatedMessage.receiverId?.toString() === selectedUser._id.toString())){
                setMessages((prevMessages) => prevMessages.map((message) => (
                    message._id === updatedMessage._id ? updatedMessage : message
                )));
            }
        })

        socket.on("messageDeleted", (messageId) => {
            if(selectedUser){
                setMessages((prevMessages) => prevMessages.filter((message) => message._id !== messageId));
            }
        })
    }

    //Function to unsubscribe from messages
    const unsubscribeFromMessages = () => {
        if(socket){
            socket.off("newMessage");
            socket.off("messageUpdated");
            socket.off("messageDeleted");
        }
    }

    useEffect(() => {
        subscribeToMessages();
        return()=> unsubscribeFromMessages();
    },[socket, selectedUser]);

    const value = {
        messages, users, selectedUser, getUsers, getMessages, sendMessage, editMessage, deleteMessage, setSelectedUser, unseenMessages, setUnseenMessages 
    }

    return (
    <ChatContext.Provider value={value}>
        {children}
    </ChatContext.Provider>
    )
}