import React, { useState, useEffect } from 'react';
import { Heart, X, Sparkles, Upload, Plus, Trash2, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { resolveMediaUrl } from '../services/config';
import { useAuth } from '../context/AuthContext';

export const Gallery = () => {
  const { user } = useAuth();
  const [images, setImages] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [lightboxImg, setLightboxImg] = useState(null);
  const [loading, setLoading] = useState(true);

  // Upload modal state (for Jazz)
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('portrait');
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const isModel = user && (user.role === 'model' || user.role === 'admin' || user.role === 'host');

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'portrait', label: 'Portraits' },
    { id: 'lifestyle', label: 'Lifestyle' },
    { id: 'glamour', label: 'Glamour' },
    { id: 'casual', label: 'Casual' },
  ];

  const fetchGallery = async () => {
    try {
      const res = await api.get('/host/gallery');
      if (res.data.success) {
        setImages(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching gallery photos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setUploadPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    if (!uploadFile && !uploadPreview) return;

    setUploading(true);
    setStatusMessage('');

    try {
      const formData = new FormData();
      if (uploadFile) formData.append('image', uploadFile);
      formData.append('caption', caption);
      formData.append('category', category);

      const res = await api.post('/host/gallery', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setStatusMessage('Photo uploaded!');
        setUploadModalOpen(false);
        setUploadFile(null);
        setUploadPreview('');
        setCaption('');
        fetchGallery();
        setTimeout(() => setStatusMessage(''), 3000);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this photo?')) return;

    try {
      const res = await api.delete(`/host/gallery/${id}`);
      if (res.data.success) {
        setImages((prev) => prev.filter((img) => img._id !== id && img.id !== id));
        if (lightboxImg?._id === id || lightboxImg?.id === id) setLightboxImg(null);
      }
    } catch (err) {
      alert('Delete failed.');
    }
  };

  const handleLike = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await api.post(`/host/gallery/${id}/like`);
      if (res.data.success) {
        setImages((prev) =>
          prev.map((img) => (img._id === id || img.id === id ? { ...img, likes: res.data.likes } : img))
        );
        if (lightboxImg && (lightboxImg._id === id || lightboxImg.id === id)) {
          setLightboxImg((prev) => ({ ...prev, likes: res.data.likes }));
        }
      }
    } catch (err) {}
  };

  const filteredImages =
    selectedCategory === 'all'
      ? images
      : images.filter((img) => img.category?.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="px-3.5 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black text-white">Photos</h1>
        {isModel && (
          <button
            onClick={() => setUploadModalOpen(true)}
            className="btn-primary px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Upload</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle className="w-4 h-4" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCategory(c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
              selectedCategory === c.id
                ? 'bg-brand-pink text-white'
                : 'bg-dark-850 text-slate-400 border border-dark-750'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 2-Col Mobile Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">Loading...</div>
      ) : filteredImages.length === 0 ? (
        <div className="glass-card p-8 text-center rounded-2xl border border-dark-750 space-y-2">
          <Sparkles className="w-8 h-8 text-brand-pink mx-auto" />
          <p className="text-sm font-bold text-white">No photos yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredImages.map((img) => (
            <div
              key={img._id || img.id}
              onClick={() => setLightboxImg(img)}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-dark-850 border border-dark-750 cursor-pointer"
            >
              <img
                src={resolveMediaUrl(img.url)}
                alt={img.caption || 'Jazz'}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark-950/90 via-transparent to-transparent" />

              {isModel && (
                <button
                  onClick={(e) => handleDeletePhoto(img._id || img.id, e)}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white z-20"
                  aria-label="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-xs z-10">
                <span className="font-semibold text-white truncate mr-1 text-[11px]">
                  {img.caption || 'Jazz'}
                </span>
                <button
                  onClick={(e) => handleLike(img._id || img.id, e)}
                  className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-dark-900/80 border border-dark-700 text-rose-400 flex-shrink-0"
                >
                  <Heart className="w-3 h-3 fill-rose-500" />
                  <span className="text-[10px] font-bold text-white font-mono">{img.likes || 0}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[410px] glass-card p-3 rounded-2xl border border-dark-700 space-y-3"
          >
            <button
              onClick={() => setLightboxImg(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-dark-900/80 text-white z-20"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src={resolveMediaUrl(lightboxImg.url)}
              alt={lightboxImg.caption}
              className="max-h-[70dvh] w-full rounded-xl object-contain"
            />

            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-white truncate">{lightboxImg.caption || 'Jazz'}</span>
              <button
                onClick={(e) => handleLike(lightboxImg._id || lightboxImg.id, e)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-pink/20 border border-brand-pink/40 text-brand-pink text-xs font-bold"
              >
                <Heart className="w-3.5 h-3.5 fill-brand-pink" />
                <span>{lightboxImg.likes || 0}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-[430px] rounded-t-3xl bg-dark-900 border-t border-x border-dark-700 p-4 space-y-4 safe-bottom">
            <div className="flex items-center justify-between border-b border-dark-750 pb-3">
              <h3 className="text-sm font-bold text-white">Upload Photo</h3>
              <button onClick={() => setUploadModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadPhoto} className="space-y-3">
              <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-dark-700 bg-dark-950 cursor-pointer">
                {uploadPreview ? (
                  <img src={uploadPreview} alt="Preview" className="max-h-36 rounded-lg object-contain" />
                ) : (
                  <div className="text-center space-y-1">
                    <Upload className="w-6 h-6 text-brand-pink mx-auto" />
                    <span className="text-xs text-slate-300 block">Select Image</span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>

              <input
                type="text"
                required
                placeholder="Caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-950 border border-dark-700 text-white text-sm focus:outline-none focus:border-brand-pink"
              >
                <option value="portrait">Portraits</option>
                <option value="lifestyle">Lifestyle</option>
                <option value="glamour">Glamour</option>
                <option value="casual">Casual</option>
              </select>

              <button
                type="submit"
                disabled={uploading}
                className="w-full btn-primary py-3 rounded-xl text-sm font-bold disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Publish'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Gallery;
