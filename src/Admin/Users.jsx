import React, { useEffect, useState } from "react";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";
import { FaEdit, FaTrash, FaSave, FaTimes } from "react-icons/fa";

const Users = () => {
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ username: "", email: "", role: "" });

  const fetchUsers = async () => {
    const snap = await getDocs(collection(db, "users"));
    const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setUsers(data);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleEdit = (user) => {
    setEditingId(user.id);
    setEditForm({ username: user.username, email: user.email, role: user.role });
  };

  const handleSave = async (id) => {
    const ref = doc(db, "users", id);
    await updateDoc(ref, editForm);
    setEditingId(null);
    fetchUsers();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    await deleteDoc(doc(db, "users", id));
    setUsers(users.filter(u => u.id !== id));
  };

  return (
    <div className="p-4 sm:p-6 bg-gray-100 min-h-screen">
      <h1 className="text-xl sm:text-2xl font-bold text-green-700 mb-4 sm:mb-6">Manage Users</h1>

      <div className="bg-white shadow rounded overflow-x-auto">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-green1 text-white">
            <tr>
              <th className="p-3 sm:p-4">Username</th>
              <th className="p-3 sm:p-4">Email</th>
              <th className="p-3 sm:p-4">Role</th>
              <th className="p-3 sm:p-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-gray-50">
                {editingId === user.id ? (
                  <>
                    <td className="p-3 sm:p-4">
                      <input
                        value={editForm.username}
                        onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                        className="border rounded px-2 py-1 w-full"
                      />
                    </td>
                    <td className="p-3 sm:p-4">
                      <input
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        className="border rounded px-2 py-1 w-full"
                      />
                    </td>
                    <td className="p-3 sm:p-4">
                      <input
                        value={editForm.role}
                        onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                        className="border rounded px-2 py-1 w-full"
                      />
                    </td>
                    <td className="p-3 sm:p-4 text-center space-x-2">
                      <button onClick={() => handleSave(user.id)} className="text-green-600 hover:text-green-800">
                        <FaSave />
                      </button>
                      <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700">
                        <FaTimes />
                      </button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="p-3 sm:p-4">{user.username}</td>
                    <td className="p-3 sm:p-4 break-all">{user.email}</td>
                    <td className="p-3 sm:p-4 capitalize">{user.role}</td>
                    <td className="p-3 sm:p-4 text-center space-x-2">
                      <button onClick={() => handleEdit(user)} className="text-blue-600 hover:text-blue-800 cursor-pointer">
                        <FaEdit />
                      </button>
                      <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:text-red-800 cursor-pointer">
                        <FaTrash />
                      </button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Users;
