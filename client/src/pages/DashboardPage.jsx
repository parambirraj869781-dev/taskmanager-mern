// Main task dashboard: filters, search, sorting, pagination, and add/edit/delete modals
import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import Navbar from '../components/Navbar';
import Pagination from '../components/Pagination';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import { useToast } from '../context/ToastContext';

const PAGE_LIMIT = 6;

export default function DashboardPage() {
  const { showSuccess, showError } = useToast();

  // Task list and pagination state from the backend
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState(null);

  // Filter, search, sort, and page controls
  const [statusTab, setStatusTab] = useState('all'); // 'all' | 'active' | 'done'
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  // Modal state for creating, editing, and deleting tasks
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search text by 300ms so we don't send an API request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch the logged-in user's tasks whenever filters, search, sort, or page change
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: PAGE_LIMIT,
        sort: sortBy,
      };
      if (statusTab === 'active') params.done = 'false';
      if (statusTab === 'done') params.done = 'true';
      if (priorityFilter) params.priority = priorityFilter;
      if (debouncedSearch) params.search = debouncedSearch;

      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks);
      setPagination(data.pagination);
    } catch (err) {
      // 401 is handled globally by AuthContext auto-logout
      if (err.response?.status !== 401) {
        showError(err.response?.data?.message || 'Failed to load tasks.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, statusTab, priorityFilter, debouncedSearch, showError]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Reset to page 1 when filters or sort change
  const handleStatusChange = (tab) => {
    setStatusTab(tab);
    setPage(1);
  };

  const handlePriorityChange = (value) => {
    setPriorityFilter(value);
    setPage(1);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setPage(1);
  };

  const clearFilters = () => {
    setStatusTab('all');
    setPriorityFilter('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortBy('newest');
    setPage(1);
  };

  // Open modal to create a brand-new task
  const openCreateModal = () => {
    setTaskToEdit(null);
    setIsTaskModalOpen(true);
  };

  // Open modal pre-filled with an existing task
  const openEditModal = (task) => {
    setTaskToEdit(task);
    setIsTaskModalOpen(true);
  };

  // Save handler used by TaskModal for both POST (create) and PUT (edit)
  const handleSaveTask = async (payload) => {
    setIsSaving(true);
    try {
      if (taskToEdit) {
        await api.put(`/tasks/${taskToEdit._id}`, payload);
        showSuccess('Task updated.');
      } else {
        await api.post('/tasks', payload);
        showSuccess('Task created.');
      }
      setIsTaskModalOpen(false);
      setTaskToEdit(null);
      fetchTasks();
    } catch (err) {
      showError(err.response?.data?.message || 'Could not save task.');
    } finally {
      setIsSaving(false);
    }
  };

  // Checkbox handler: flips the task's done status via PUT /api/tasks/:id
  const handleToggleDone = async (task) => {
    setBusyTaskId(task._id);
    try {
      await api.put(`/tasks/${task._id}`, { done: !task.done });
      showSuccess(task.done ? 'Marked task as active.' : 'Task completed!');
      fetchTasks();
    } catch (err) {
      showError(err.response?.data?.message || 'Could not update task.');
    } finally {
      setBusyTaskId(null);
    }
  };

  // Delete handler called after the user confirms in ConfirmModal
  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/tasks/${taskToDelete._id}`);
      showSuccess('Task deleted.');
      setTaskToDelete(null);

      // If we deleted the last task on a page > 1, step back one page
      if (tasks.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchTasks();
      }
    } catch (err) {
      showError(err.response?.data?.message || 'Could not delete task.');
    } finally {
      setIsDeleting(false);
    }
  };

  const hasActiveFilters =
    statusTab !== 'all' || Boolean(priorityFilter) || Boolean(debouncedSearch);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="dashboard-container">
        {/* Top title bar + Add Task CTA */}
        <section className="dashboard-header">
          <div>
            <h1>My Tasks</h1>
            <p className="subtitle">
              {pagination.total} {pagination.total === 1 ? 'task' : 'tasks'} found
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + New Task
          </button>
        </section>

        {/* Filter tabs, search input, priority dropdown, and sort dropdown */}
        <section className="toolbar">
          <div className="tabs" role="tablist" aria-label="Filter tasks by status">
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'done', label: 'Done' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.id}
                className={`tab-btn ${statusTab === tab.id ? 'tab-btn-active' : ''}`}
                onClick={() => handleStatusChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="toolbar-controls">
            <input
              type="search"
              className="search-input"
              placeholder="Search tasks by title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search tasks by title"
            />

            <select
              value={priorityFilter}
              onChange={(e) => handlePriorityChange(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              aria-label="Sort tasks"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="dueDateAsc">Due Date (Soonest)</option>
              <option value="dueDateDesc">Due Date (Latest)</option>
              <option value="priorityHigh">Priority (High → Low)</option>
              <option value="priorityLow">Priority (Low → High)</option>
              <option value="titleAsc">Title (A → Z)</option>
            </select>
          </div>
        </section>

        {/* Task list, loading spinner, or empty state */}
        {loading ? (
          <div className="loading-box">
            <div className="spinner" aria-label="Loading tasks" />
            <p>Loading your tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">📋</div>
            <h2>{hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}</h2>
            <p>
              {hasActiveFilters
                ? 'Try adjusting your search or filter settings.'
                : 'Create your first task to start tracking your work.'}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="btn btn-outline" onClick={clearFilters}>
                Clear Filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                + Create First Task
              </button>
            )}
          </div>
        ) : (
          <>
            <section className="task-list" aria-label="Task list">
              {tasks.map((task) => (
                <TaskCard
                  key={task._id}
                  task={task}
                  onToggleDone={handleToggleDone}
                  onEdit={openEditModal}
                  onDelete={setTaskToDelete}
                  isUpdating={busyTaskId === task._id}
                />
              ))}
            </section>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </>
        )}
      </main>

      {/* Modals for Add/Edit and Delete Confirmation */}
      <TaskModal
        isOpen={isTaskModalOpen}
        taskToEdit={taskToEdit}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        isSaving={isSaving}
      />

      <ConfirmModal
        isOpen={Boolean(taskToDelete)}
        taskTitle={taskToDelete?.title || ''}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
}
