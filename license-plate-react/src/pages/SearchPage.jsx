import React, { useState, useEffect } from "react";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Image as ImageIcon
} from "lucide-react";
import { DetectionAPI, UsersAPI, API_BASE } from "../api/client";
import { formatTime } from "../utils/timeFormat";

export default function SearchPlates() {
  const [query, setQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [owners, setOwners] = useState([]);
  const [source, setSource] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);

  const [results, setResults] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const selected = results.find((r) => r.id === selectedId) || null;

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

  const buildSearchParams = (pageNum = page) => ({
    plate: query.trim(),
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    userId: selectedUserId || undefined,
    source: source || undefined,
    page: pageNum,
    pageSize,
  });

  const handleSearch = async (e, pageNum = 1) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    setSelectedId(null);
    setPage(pageNum);

    try {
      const data = await DetectionAPI.search(buildSearchParams(pageNum));
      setResults(data.items || []);
      setTotalResults(data.total || 0);
      setTotalPages(data.pages || 1);
      setHasSearched(true);
      if (data.items?.length > 0) {
        setSelectedId(data.items[0].id);
      }
    } catch (err) {
      console.error(err);
      setError("Search failed. Check backend is running.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    handleSearch(null, newPage);
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setPage(1);
    setTimeout(() => handleSearch(null, 1), 0);
  };

  const handleClearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setSelectedUserId("");
    setSource("");
  };

  const handleRowClick = (item) => {
    setSelectedId((prev) => (prev === item.id ? null : item.id));
  };

  const hasActiveFilters = dateFrom || dateTo || selectedUserId || source;

  return (
    <div className="space-y-6">
      <div className="card">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Search size={24} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-100">Search Plates</h1>
            <p className="text-sm text-zinc-500">Click any record to view details</p>
          </div>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="label">Plate Contains</label>
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10"
                  placeholder="e.g. BAA or 1234"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="btn-primary flex items-center gap-2"
                disabled={loading}
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                {loading ? "Searching..." : "Search"}
              </button>
              <button
                type="button"
                className={`btn-secondary flex items-center gap-2 ${hasActiveFilters ? 'border-[var(--accent)] text-[var(--accent)]' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter size={16} />
                Filters
                {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />}
              </button>
            </div>
          </div>

          {/* Collapsible Filter Panel */}
          {showFilters && (
            <div className="p-4 rounded-xl bg-surface-elevated border border-zinc-800 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="label">Date From</label>
                  <input
                    type="date"
                    className="input"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Date To</label>
                  <input
                    type="date"
                    className="input"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Owner</label>
                  <select
                    className="select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    <option value="">All Owners</option>
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>{o.full_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Source</label>
                  <select className="select" value={source} onChange={(e) => setSource(e.target.value)}>
                    <option value="">All Sources</option>
                    <option value="camera">Camera</option>
                    <option value="manual">Manual</option>
                    <option value="upload">Upload</option>
                  </select>
                </div>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="mt-4 text-sm text-zinc-400 hover:text-zinc-200 flex items-center gap-1"
                  onClick={handleClearFilters}
                >
                  <X size={14} />
                  Clear filters
                </button>
              )}
            </div>
          )}
        </form>

        {error && (
          <div className="flex items-center gap-2 mt-4 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
            <X size={16} />
            {error}
          </div>
        )}

        {hasSearched && !loading && (
          <p className="text-sm text-zinc-500 mt-4">
            <span className="text-zinc-300 font-medium">{totalResults}</span> match{totalResults !== 1 ? "es" : ""} found
          </p>
        )}

        {/* Results Table */}
        <div className="table-container mt-4">
          <table className="table">
            <thead>
              <tr>
                <th className="w-16">Image</th>
                <th>Plate</th>
                <th>Confidence</th>
                <th>Source</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && !loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mb-3">
                        <Search size={20} className="text-zinc-600" />
                      </div>
                      <p className="text-zinc-500">
                        {hasSearched ? "No records found matching your criteria." : "Enter a search term to find plates."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                results.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => handleRowClick(item)}
                    className={`cursor-pointer ${selectedId === item.id ? "bg-[var(--accent-soft)]" : ""}`}
                  >
                    <td>
                      {item.plate_image_url ? (
                        <img
                          src={`${API_BASE}${item.plate_image_url}`}
                          alt="Plate"
                          className="w-12 h-8 object-cover rounded border border-zinc-700"
                          onError={(e) => { e.target.style.display = "none"; }}
                        />
                      ) : (
                        <div className="w-12 h-8 rounded bg-zinc-800 flex items-center justify-center">
                          <ImageIcon size={14} className="text-zinc-600" />
                        </div>
                      )}
                    </td>
                    <td><span className="badge">{item.plate}</span></td>
                    <td>
                      {item.confidence != null ? (
                        <span className={`font-medium ${
                          item.confidence >= 0.8 ? 'text-green-400' :
                          item.confidence >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {(item.confidence * 100).toFixed(1)}%
                        </span>
                      ) : <span className="text-zinc-600">N/A</span>}
                    </td>
                    <td>
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                        item.source === 'camera' ? 'bg-blue-500/15 text-blue-400' :
                        item.source === 'upload' ? 'bg-purple-500/15 text-purple-400' :
                        'bg-zinc-700 text-zinc-400'
                      }`}>
                        {item.source ?? "-"}
                      </span>
                    </td>
                    <td className="text-zinc-400 text-sm">{formatTime(item.timestamp)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {hasSearched && totalPages > 0 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 transition-colors"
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
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 transition-colors"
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

        {/* Detail Panel */}
        {selected && (
          <div className="mt-6 p-6 rounded-xl bg-surface-elevated border border-zinc-800 animate-slide-up">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Images Column */}
              <div className="space-y-4">
                <div>
                  <p className="label mb-2">Plate Image</p>
                  {selected.plate_image_url ? (
                    <img
                      src={`${API_BASE}${selected.plate_image_url}`}
                      alt="Detected plate"
                      className="w-full rounded-lg border border-zinc-700"
                    />
                  ) : (
                    <div className="h-32 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-600 text-sm">
                      No image available
                    </div>
                  )}
                </div>
                <div>
                  <p className="label mb-2">Owner ID Card</p>
                  {selected.user_id_image_url ? (
                    <img
                      src={`${API_BASE}${selected.user_id_image_url}`}
                      alt="Owner ID"
                      className="w-full rounded-lg border border-zinc-700"
                    />
                  ) : (
                    <div className="h-32 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-600 text-sm">
                      No ID linked
                    </div>
                  )}
                </div>
              </div>

              {/* Details Column */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                  Detection Details
                  <span className="badge">{selected.plate}</span>
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-zinc-800/50">
                    <p className="text-xs text-zinc-500 mb-1">Owner Name</p>
                    <p className="text-sm font-medium text-zinc-200">{selected.user_name ?? "Unassigned"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-800/50">
                    <p className="text-xs text-zinc-500 mb-1">Owner ID</p>
                    <p className="text-sm font-medium text-zinc-200">{selected.user_id ?? "-"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-800/50">
                    <p className="text-xs text-zinc-500 mb-1">Confidence</p>
                    <p className="text-sm font-medium text-zinc-200">
                      {selected.confidence != null ? `${(selected.confidence * 100).toFixed(1)}%` : "-"}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-800/50">
                    <p className="text-xs text-zinc-500 mb-1">Source</p>
                    <p className="text-sm font-medium text-zinc-200">{selected.source?.toUpperCase() ?? "-"}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-zinc-800/50 col-span-2">
                    <p className="text-xs text-zinc-500 mb-1">Timestamp</p>
                    <p className="text-sm font-medium text-zinc-200">{formatTime(selected.timestamp)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
