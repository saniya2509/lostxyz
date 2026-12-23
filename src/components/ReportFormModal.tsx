import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Info, Loader2, Trash2, Upload, X } from 'lucide-react';
import { ApiError, createItem } from '../lib/api';
import {
  getTodayDateInput,
  isValidEmail,
  isValidPhone,
  isValidPin,
  resizeImageToJpegBase64,
} from '../lib/utils';
import { CATEGORIES, LOCATIONS, type ItemType, type ToastTone } from '../types';

interface ReportFormModalProps {
  initialType: ItemType;
  studentId: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
  onToast: (message: string, tone: ToastTone) => void;
}

export function ReportFormModal({
  initialType,
  studentId,
  onClose,
  onCreated,
  onToast,
}: ReportFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState<string>(LOCATIONS[0]);
  const [date, setDate] = useState<string>(getTodayDateInput());
  const [description, setDescription] = useState('');

  const [holding, setHolding] = useState<'with_me' | 'submitted'>('with_me');
  const [place, setPlace] = useState('');
  const [department, setDepartment] = useState('');

  const [imageBase64, setImageBase64] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [processingImage, setProcessingImage] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [campusCode, setCampusCode] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessingImage(true);
    try {
      const { base64, previewUrl } = await resizeImageToJpegBase64(file, 800);
      setImageBase64(base64);
      setImagePreview(previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function clearPhoto() {
    setImageBase64('');
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting || processingImage) return;
    setError('');

    if (!title.trim() || !category || !location || !date || !description.trim()) {
      setError('Fill in all required item details.');
      return;
    }
    if (type === 'found') {
      if (!imageBase64) {
        setError('A photo is required for found items.');
        return;
      }
      if (holding === 'submitted' && (!place.trim() || !department.trim())) {
        setError('Enter the place and department where the item was submitted.');
        return;
      }
    }
    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Phone number must be empty or exactly 10 digits.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Choose a 4-digit PIN (used later to mark the item as returned).');
      return;
    }
    if (!campusCode.trim()) {
      setError('Enter the campus code at the end of the form.');
      return;
    }

    setSubmitting(true);
    try {
      await createItem(studentId, {
        code: campusCode.trim(),
        type,
        title: title.trim(),
        category,
        description: description.trim(),
        location,
        date,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        pin: pin.trim(),
        image: imageBase64,
        ...(type === 'found'
          ? {
              holding,
              place: holding === 'submitted' ? place.trim() : '',
              department: holding === 'submitted' ? department.trim() : '',
            }
          : {}),
      });
      onToast(
        type === 'lost' ? 'Lost item report published.' : 'Found item report published.',
        'success'
      );
      await onCreated();
      onClose();
    } catch (err) {
      // Keep all form data intact on failure
      const msg = err instanceof ApiError ? err.message : 'Could not publish report. Please try again.';
      setError(msg);
      onToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1B2733]/50 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-form-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="glass-modal animate-modal-rise w-full max-w-2xl max-h-[94svh] sm:max-h-[90svh] rounded-t-[28px] sm:rounded-[28px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E6ECF2] bg-white/90 shrink-0">
          <h2 id="report-form-title" className="text-lg font-semibold text-[#1B2733]">
            Report an item
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#506273] hover:bg-[#EBF1F6] hover:text-[#1B2733] transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close report form"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5" noValidate>
          {/* Lost / Found Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#EBF1F6]" role="group" aria-label="Report type">
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setType('lost');
                if (error) setError('');
              }}
              aria-pressed={type === 'lost'}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                type === 'lost'
                  ? 'bg-[#4A6B8A] text-white shadow-sm'
                  : 'text-[#506273] hover:text-[#1B2733]'
              }`}
            >
              I Lost
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setType('found');
                if (error) setError('');
              }}
              aria-pressed={type === 'found'}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                type === 'found'
                  ? 'bg-[#C45B41] text-white shadow-sm'
                  : 'text-[#506273] hover:text-[#1B2733]'
              }`}
            >
              I Found
            </button>
          </div>

          {/* Item details */}
          <div className="space-y-4">
            <div>
              <label htmlFor="report-title" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                Item title <span className="text-[#C45B41]">*</span>
              </label>
              <input
                id="report-title"
                type="text"
                maxLength={120}
                placeholder={type === 'lost' ? 'e.g. Black Sony headphones' : 'e.g. Blue Milton water bottle'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={submitting}
                className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="report-category" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Category <span className="text-[#C45B41]">*</span>
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-3.5 text-sm text-[#1B2733] focus:bg-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-location" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Location <span className="text-[#C45B41]">*</span>
                </label>
                <select
                  id="report-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-3.5 text-sm text-[#1B2733] focus:bg-white"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-date" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Date <span className="text-[#C45B41]">*</span>
                </label>
                <input
                  id="report-date"
                  type="date"
                  max={getTodayDateInput()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-3.5 text-sm text-[#1B2733] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="report-description" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                Description <span className="text-[#C45B41]">*</span>
              </label>
              <textarea
                id="report-description"
                rows={3}
                maxLength={500}
                placeholder="Include identifying marks, brand, color, or where exactly you saw it."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
                className="w-full rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 py-3 text-sm text-[#1B2733] focus:bg-white resize-y"
              />
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <span className="block text-sm font-medium text-[#1B2733] mb-1.5">
              Photo{' '}
              {type === 'found' ? (
                <span className="text-[#C45B41]">* (required for found items)</span>
              ) : (
                <span className="text-[#647587] font-normal">(optional)</span>
              )}
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={submitting || processingImage}
              className="sr-only"
              id="report-photo-input"
            />

            {imagePreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#D4DFE9] bg-[#F4F6F9]">
                <img
                  src={imagePreview}
                  alt="Selected item preview"
                  className="w-full max-h-64 object-cover"
                />
                <div className="absolute right-3 bottom-3 flex gap-2">
                  <label
                    htmlFor="report-photo-input"
                    className="min-h-[44px] px-4 rounded-xl bg-white/95 hover:bg-white text-[#1B2733] text-xs font-medium inline-flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replace</span>
                  </label>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={clearPhoto}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#9E3524] hover:bg-[#822A1B] text-white inline-flex items-center justify-center shadow cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="report-photo-input"
                className="flex flex-col items-center justify-center gap-2 min-h-[128px] rounded-2xl border-2 border-dashed border-[#C7D5E2] bg-[#F8FAFC] hover:bg-[#EBF1F6]/60 px-4 py-5 text-center transition-colors cursor-pointer"
              >
                {processingImage ? (
                  <>
                    <Loader2 className="h-6 w-6 text-[#4A6B8A] animate-spin" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#1B2733]">Optimizing photo...</span>
                  </>
                ) : (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#4A6B8A] shadow-sm">
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-sm font-medium text-[#1B2733]">Tap to upload a photo</span>
                    <span className="text-xs text-[#647587]">
                      Automatically resized to 800px JPEG before upload
                    </span>
                  </>
                )}
              </label>
            )}
          </div>

          {/* Holding option for Found items */}
          {type === 'found' && (
            <div className="rounded-2xl bg-[#FDF0EC]/70 p-4 space-y-3.5">
              <p className="text-sm font-semibold text-[#1B2733]">
                Is it with you or submitted somewhere? <span className="text-[#C45B41]">*</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setHolding('with_me')}
                  aria-pressed={holding === 'with_me'}
                  className={`min-h-[46px] px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    holding === 'with_me'
                      ? 'bg-[#C45B41] border-[#C45B41] text-white'
                      : 'bg-white border-[#E6CFC7] text-[#1B2733] hover:bg-[#FFF8F6]'
                  }`}
                >
                  With me
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setHolding('submitted')}
                  aria-pressed={holding === 'submitted'}
                  className={`min-h-[46px] px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    holding === 'submitted'
                      ? 'bg-[#C45B41] border-[#C45B41] text-white'
                      : 'bg-white border-[#E6CFC7] text-[#1B2733] hover:bg-[#FFF8F6]'
                  }`}
                >
                  Submitted somewhere
                </button>
              </div>

              {holding === 'submitted' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="report-place" className="block text-xs font-medium text-[#1B2733] mb-1">
                      Place / desk <span className="text-[#C45B41]">*</span>
                    </label>
                    <input
                      id="report-place"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. Library Front Desk"
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      disabled={submitting}
                      className="w-full min-h-[44px] rounded-xl border border-[#E6CFC7] bg-white px-3.5 text-sm text-[#1B2733]"
                    />
                  </div>
                  <div>
                    <label htmlFor="report-department" className="block text-xs font-medium text-[#1B2733] mb-1">
                      Department <span className="text-[#C45B41]">*</span>
                    </label>
                    <input
                      id="report-department"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. Security / CSE Office"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      disabled={submitting}
                      className="w-full min-h-[44px] rounded-xl border border-[#E6CFC7] bg-white px-3.5 text-sm text-[#1B2733]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Poster contact details */}
          <div className="pt-2 border-t border-[#E6ECF2] space-y-3.5">
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#EBF1F6] px-4 py-3 text-xs text-[#314252]">
              <Info className="h-4 w-4 text-[#4A6B8A] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Your name, email, and phone number will be visible to logged-in students.</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="report-name" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Your name <span className="text-[#C45B41]">*</span>
                </label>
                <input
                  id="report-name"
                  type="text"
                  maxLength={80}
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="report-email" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Email <span className="text-[#C45B41]">*</span>
                </label>
                <input
                  id="report-email"
                  type="email"
                  maxLength={120}
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="report-phone" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  Phone <span className="text-[#647587] font-normal">(optional, 10 digits)</span>
                </label>
                <input
                  id="report-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] tabular-nums focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="report-pin" className="block text-sm font-medium text-[#1B2733] mb-1.5">
                  4-digit PIN <span className="text-[#C45B41]">*</span>
                </label>
                <input
                  id="report-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Used to mark returned"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] tabular-nums focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Campus Code at the end */}
          <div className="pt-2 border-t border-[#E6ECF2]">
            <label htmlFor="report-campus-code" className="block text-sm font-medium text-[#1B2733] mb-1.5">
              Campus code <span className="text-[#C45B41]">*</span>
            </label>
            <input
              id="report-campus-code"
              type="text"
              autoComplete="off"
              placeholder="Enter department campus code"
              value={campusCode}
              onChange={(e) => setCampusCode(e.target.value)}
              disabled={submitting}
              className="w-full min-h-[46px] rounded-2xl border border-[#D4DFE9] bg-[#F8FAFC] px-4 text-sm text-[#1B2733] focus:bg-white"
            />
            <p className="mt-1.5 text-xs text-[#506273]">
              Required only when filing a report to verify campus submissions.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-2xl bg-[#FDF0EC] px-4 py-3 text-sm font-medium text-[#9E3524]">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-2xl bg-[#EEF2F6] hover:bg-[#E1E8EF] text-[#1B2733] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || processingImage}
              className={`min-h-[48px] px-6 rounded-2xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-65 ${
                type === 'lost'
                  ? 'bg-[#4A6B8A] hover:bg-[#3B5873]'
                  : 'bg-[#C45B41] hover:bg-[#AA4D36]'
              }`}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>
                {submitting
                  ? 'Publishing...'
                  : type === 'lost'
                    ? 'Publish lost report'
                    : 'Publish found report'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
