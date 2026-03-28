import React, { useState, useEffect, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { instructorService } from '@/services/instructor.service';
import type { Instructor } from '@/types';

export const InstructorManagementPage: React.FC = () => {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);

  const loadInstructors = async () => {
    try {
      setLoading(true);
      const data = await instructorService.getInstructors();
      setInstructors(data);
    } catch (err) {
      setError('Failed to load instructors');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInstructors();
  }, []);

  const handleCreateInstructor = async () => {
    try {
      setError(null);
      if (!formData.email || !formData.password || !formData.name) {
        setError('All fields are required');
        return;
      }

      await instructorService.createInstructor({
        email: formData.email,
        password: formData.password,
        name: formData.name,
      });

      setFormData({ name: '', email: '', password: '' });
      setShowCreateForm(false);
      await loadInstructors();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create instructor');
      console.error(err);
    }
  };

  const handleUpdateInstructor = async (id: string) => {
    try {
      setError(null);
      await instructorService.updateInstructor(id, {
        name: formData.name,
        email: formData.email,
        password: formData.password || undefined,
      });

      setEditingId(null);
      setFormData({ name: '', email: '', password: '' });
      await loadInstructors();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update instructor');
      console.error(err);
    }
  };

  const handleDeleteInstructor = async (id: string) => {
    if (confirm('Are you sure you want to delete this instructor?')) {
      try {
        setError(null);
        await instructorService.deleteInstructor(id);
        await loadInstructors();
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to delete instructor');
        console.error(err);
      }
    }
  };

  const handleEdit = (instructor: Instructor) => {
    setEditingId(instructor.id);
    setFormData({
      name: instructor.name || '',
      email: instructor.email,
      password: '',
    });
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Manage Instructors</h1>
        <Button
          onClick={() => {
            setShowCreateForm(true);
            setEditingId(null);
            setFormData({ name: '', email: '', password: '' });
            setError(null);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Add New Instructor
        </Button>
      </div>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {(showCreateForm || editingId) && (
        <div className="bg-white dark:bg-slate-950 p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">
            {editingId ? 'Edit Instructor' : 'Create New Instructor'}
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Instructor name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, email: e.target.value })}
                placeholder="instructor@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                {editingId ? 'New Password (leave blank to keep current)' : 'Password'}
              </label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, password: e.target.value })}
                placeholder={editingId ? "Change password" : "Minimum 8 characters"}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => (editingId ? handleUpdateInstructor(editingId) : handleCreateInstructor())}
                className="bg-green-600 hover:bg-green-700"
              >
                {editingId ? 'Update' : 'Create'}
              </Button>
              <Button
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingId(null);
                  setFormData({ name: '', email: '', password: '' });
                  setError(null);
                }}
                className="bg-gray-600 hover:bg-gray-700"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8">Loading instructors...</div>
      ) : instructors.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">No instructors found</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-100 dark:bg-slate-800">
                <th className="border p-3 text-left">Name</th>
                <th className="border p-3 text-left">Email</th>
                <th className="border p-3 text-left">Created</th>
                <th className="border p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {instructors.map((instructor) => (
                <tr key={instructor.id} className="hover:bg-gray-50 dark:hover:bg-slate-900">
                  <td className="border p-3">{instructor.name || '-'}</td>
                  <td className="border p-3">{instructor.email}</td>
                  <td className="border p-3">{instructor.created_at ? new Date(instructor.created_at).toLocaleDateString() : '-'}</td>
                  <td className="border p-3 text-center space-x-2">
                    <Button
                      onClick={() => handleEdit(instructor)}
                      className="bg-blue-600 hover:bg-blue-700 text-xs py-1 px-2"
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => handleDeleteInstructor(instructor.id)}
                      className="bg-red-600 hover:bg-red-700 text-xs py-1 px-2"
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
