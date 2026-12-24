import { memoryStore, saveMemoryStore } from '../config/memoryStore.js';

// @desc    Get all active services
// @route   GET /api/services
// @access  Public
export const getServices = async (req, res, next) => {
  try {
    return res.json({ success: true, count: memoryStore.services.length, data: memoryStore.services });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a service (name, durations, prices)
// @route   PUT /api/services/:id
// @access  Private (Model / Jazz only)
export const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, durations, price, isActive, features } = req.body;

    const idx = memoryStore.services.findIndex((s) => s.id === id || s._id === id);
    if (idx !== -1) {
      if (title !== undefined) memoryStore.services[idx].title = title;
      if (description !== undefined) memoryStore.services[idx].description = description;
      if (durations !== undefined) memoryStore.services[idx].durations = durations;
      if (price !== undefined) memoryStore.services[idx].price = price;
      if (isActive !== undefined) memoryStore.services[idx].isActive = isActive;
      if (features !== undefined) memoryStore.services[idx].features = features;

      saveMemoryStore();

      return res.json({
        success: true,
        message: 'Service updated successfully!',
        data: memoryStore.services[idx],
      });
    }

    return res.status(404).json({ success: false, message: 'Service not found.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a new service
// @route   POST /api/services
// @access  Private (Model / Jazz only)
export const createService = async (req, res, next) => {
  try {
    const { title, type, description, durations, price, icon = 'Sparkles', features = [] } = req.body;

    const newService = {
      id: `svc_${Date.now()}`,
      title,
      type: type || 'custom',
      description,
      icon,
      durations: durations || [],
      price: price || 0,
      features,
      isActive: true,
    };

    memoryStore.services.push(newService);
    saveMemoryStore();

    return res.status(201).json({
      success: true,
      message: 'New service created successfully!',
      data: newService,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a service
// @route   DELETE /api/services/:id
// @access  Private (Model / Jazz only)
export const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const before = memoryStore.services.length;
    memoryStore.services = memoryStore.services.filter((s) => s.id !== id && s._id !== id);
    if (memoryStore.services.length === before) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }
    saveMemoryStore();
    return res.json({ success: true, message: 'Service deleted.' });
  } catch (error) {
    next(error);
  }
};
