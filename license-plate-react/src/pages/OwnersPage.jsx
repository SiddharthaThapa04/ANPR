import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Phone,
  CreditCard,
  Car,
  Loader2,
  AlertCircle,
  Image as ImageIcon
} from "lucide-react";
import { UsersAPI, API_BASE } from "../api/client";
import { formatTime } from "../utils/timeFormat";

export default function OwnersPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [idFile, setIdFile] = useState(null);
  const [plateFile, setPlateFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [owners, setOwners] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const loadOwners = async () => {
    try {
      const data = await UsersAPI.list();
      setOwners(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load owners");
    }
  };

  useEffect(() => {
    loadOwners();
  }, []);

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    setLoading(true);
    setError(null);
    try {
      await UsersAPI.create({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        idImageFile: idFile,
        plateImageFile: plateFile,
      });
      setFullName("");
      setPhone("");
      setIdFile(null);
      setPlateFile(null);
      showSuccess("Owner added successfully!");
      await loadOwners();
    } catch (err) {
      console.error(err);
      setError("Failed to create owner");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Owner Card */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <UserPlus size={24} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-100">Add New Owner</h1>
            <p className="text-sm text-zinc-500">Register owners and upload their ID cards</p>
          </div>
        </div>

        {success && (
          <div className="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-green-500/10 text-green-400 text-sm">
            <UserPlus size={16} />
            {success}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 mb-4 rounded-lg bg-red-500/10 text-red-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <div className="relative">
                <Users size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10"
                  placeholder="Enter full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Phone (Optional)</label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10"
                  placeholder="Enter phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">ID Card Image (Optional)</label>
              <div className="relative">
                <CreditCard size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-zinc-800 file:text-zinc-300 hover:file:bg-zinc-700"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <div>
              <label className="label">Number Plate Image (Optional)</label>
              <div className="relative">
                <Car size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-zinc-800 file:text-zinc-300 hover:file:bg-zinc-700"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPlateFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary flex items-center gap-2"
            disabled={loading || !fullName.trim()}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <UserPlus size={16} />
                Add Owner
              </>
            )}
          </button>
        </form>
      </div>

      {/* Owners List Card */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400">
              <Users size={24} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">Registered Owners</h2>
              <p className="text-sm text-zinc-500">These records can be linked to detections</p>
            </div>
          </div>
          <span className="badge">
            {owners.length} owner{owners.length !== 1 ? 's' : ''}
          </span>
        </div>

        {owners.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
              <Users size={28} className="text-zinc-600" />
            </div>
            <p className="text-zinc-400 mb-1">No owners registered</p>
            <p className="text-sm text-zinc-600">Add an owner using the form above</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>ID Image</th>
                  <th>Plate Image</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {owners.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-bold">
                          {o.full_name?.charAt(0).toUpperCase() || "?"}
                        </div>
                        <span className="font-medium text-zinc-200">{o.full_name}</span>
                      </div>
                    </td>
                    <td className="text-zinc-400">
                      {o.phone || <span className="text-zinc-600">-</span>}
                    </td>
                    <td>
                      {o.id_image_path ? (
                        <img
                          src={`${API_BASE}${o.id_image_path}`}
                          alt="ID"
                          className="w-16 h-10 object-cover rounded-lg border border-zinc-700"
                        />
                      ) : (
                        <div className="w-16 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
                          <ImageIcon size={16} className="text-zinc-600" />
                        </div>
                      )}
                    </td>
                    <td>
                      {o.plate_image_path ? (
                        <img
                          src={`${API_BASE}${o.plate_image_path}`}
                          alt="Plate"
                          className="w-16 h-10 object-cover rounded-lg border border-zinc-700"
                        />
                      ) : (
                        <div className="w-16 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
                          <Car size={16} className="text-zinc-600" />
                        </div>
                      )}
                    </td>
                    <td className="text-zinc-400 text-sm">
                      {formatTime(o.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
