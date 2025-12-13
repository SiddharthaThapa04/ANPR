import React, { useEffect, useState } from "react";
import {
  Database,
  Plus,
  Pencil,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Check,
  X,
  Image as ImageIcon
} from "lucide-react";
import { DetectionAPI, UsersAPI, API_BASE } from "../api/client";
import { formatTime } from "../utils/timeFormat";

function CrudPage() {
  const [plate, setPlate] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [owners, setOwners] = useState([]);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);

  useEffect(() => {
    loadRecords();
  }, [page, pageSize]);

  useEffect(() => {
    loadOwners();
  }, []);

  const loadOwners = async () => {
    try {
      const data = await UsersAPI.list();
      setOwners(data);
    } catch (err) {
      console.error("Failed to load owners", err);
    }
  };

  const loadRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await DetectionAPI.list({ page, pageSize });
      setRecords(data.items || []);
      setTotalRecords(data.total || 0);
      setTotalPages(data.pages || 1);
    } catch (err) {
      console.error(err);
      setError("Failed to load records. Check backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPlate("");
    setSelectedUserId("");
    setEditingId(null);
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!plate.trim()) return;

    setLoading(true);
    setError(null);

    try {
      if (editingId) {
        await DetectionAPI.update(editingId, {
          plate: plate.trim(),
          user_id: selectedUserId ? parseInt(selectedUserId) : null,
        });
        showSuccess("Record updated successfully!");
      } else {
        await DetectionAPI.create({
          plate: plate.trim(),
          source: "manual",
          user_id: selectedUserId ? parseInt(selectedUserId) : null,
        });
        showSuccess("Record added successfully!");
      }
      resetForm();
      loadRecords();
    } catch (err) {
      console.error(err);
      setError(editingId ? "Failed to update record." : "Failed to add record.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await DetectionAPI.delete(id);
      showSuccess("Record deleted successfully!");
      if (editingId === id) {
        resetForm();
      }
      loadRecords();
    } catch (err) {
      console.error(err);
      setError("Failed to delete record.");
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (record) => {
    setEditingId(record.id);
    setPlate(record.plate);
    setSelectedUserId(record.user_id ? record.user_id.toString() : "");
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(1);
  };

  const handleExport = () => {
    DetectionAPI.exportCSV({});
  };

  const handleClearAll = async () => {
    if (!window.confirm(`Delete all ${totalRecords} records? This cannot be undone.`)) return;

    setLoading(true);
    setError(null);
    try {
      await DetectionAPI.deleteAll();
      showSuccess("All records cleared!");
      loadRecords();
    } catch (err) {
      console.error(err);
      setError("Failed to clear records.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Database size={24} />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-zinc-100">Database Records</h1>
              <p className="text-sm text-zinc-500">Manage plate detection records</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-secondary flex items-center gap-2"
              onClick={handleExport}
            >
              <Download size={16} />
              Export CSV
            </button>
            <button
              type="button"
              className="btn-danger flex items-center gap-2"
              onClick={handleClearAll}
              disabled={loading || totalRecords === 0}
            >
              <Trash2 size={16} />
              Clear All
            </button>
          </div>
        </div>

        {/* Messages */}
        {successMsg && (
          <div className="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-green-500/10 text-green-400 text-sm">
            <Check size={16} />
            {successMsg}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-red-500/10 text-red-400 text-sm">
            <X size={16} />
            {error}
          </div>
        )}

        {/* Add/Edit Form */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="label">Plate Number</label>
              <input
                className="input"
                placeholder="e.g. B AE 3366"
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-48">
              <label className="label">Owner</label>
              <select
                className="select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">No owner</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>{o.full_name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="btn-primary flex items-center gap-2"
                disabled={loading || !plate.trim()}
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : editingId ? (
                  <Check size={16} />
                ) : (
                  <Plus size={16} />
                )}
                {loading ? "Saving..." : editingId ? "Save" : "Add"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Record count */}
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-zinc-500">
            <span className="text-zinc-300 font-medium">{totalRecords}</span> record{totalRecords !== 1 ? "s" : ""} in database
          </p>
        </div>

        {/* Table */}
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th className="w-32">Image</th>
                <th>Plate</th>
                <th>Confidence</th>
                <th>Owner</th>
                <th>Source</th>
                <th>When</th>
                <th className="w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8">
                    <Loader2 size={24} className="animate-spin mx-auto text-zinc-500" />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-zinc-500">
                    No records yet. Add a plate above or scan from the dashboard.
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr
                    key={record.id}
                    className={editingId === record.id ? "bg-[var(--accent-soft)]" : ""}
                  >
                    <td>
                      {record.plate_image_url ? (
                        <img
                          src={`${API_BASE}${record.plate_image_url}`}
                          alt="Plate"
                          className="w-28 h-16 object-cover rounded-lg border border-zinc-700"
                          onError={(e) => {
                            e.target.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-28 h-16 rounded-lg bg-zinc-800 flex items-center justify-center">
                          <ImageIcon size={24} className="text-zinc-600" />
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="badge">{record.plate}</span>
                    </td>
                    <td>
                      {record.confidence != null ? (
                        <span className={`font-medium ${
                          record.confidence >= 0.8 ? 'text-green-400' :
                          record.confidence >= 0.5 ? 'text-yellow-400' :
                          'text-red-400'
                        }`}>
                          {(record.confidence * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-zinc-600">N/A</span>
                      )}
                    </td>
                    <td className="text-zinc-300">
                      {record.user_name || <span className="text-zinc-600">-</span>}
                    </td>
                    <td>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        record.source === 'camera' ? 'bg-blue-500/15 text-blue-400' :
                        record.source === 'upload' ? 'bg-purple-500/15 text-purple-400' :
                        record.source === 'manual' ? 'bg-zinc-700 text-zinc-400' :
                        'bg-zinc-800 text-zinc-500'
                      }`}>
                        {record.source || "-"}
                      </span>
                    </td>
                    <td className="text-zinc-400 text-sm">
                      {formatTime(record.timestamp)}
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                          onClick={() => startEdit(record)}
                          disabled={loading}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          onClick={() => handleDelete(record.id)}
                          disabled={loading}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 0 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-zinc-400">
                Page <span className="text-zinc-200 font-medium">{page}</span> of <span className="text-zinc-200 font-medium">{totalPages}</span>
              </span>
              <button
                type="button"
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages || loading}
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-500">Show:</span>
              <select
                className="select w-auto py-1.5 px-3 text-sm"
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CrudPage;
