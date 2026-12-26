import React, { useState, useRef, useEffect } from "react";
import { useTripStore } from "../../store/tripStore";
import {
  X,
  User,
  MapPin,
  Camera,
  Check,
  ShieldCheck,
  LogOut,
  UserPlus,
} from "lucide-react";

export const UserProfileModal: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    isUserProfileModalOpen,
    setUserProfileModalOpen,
    setAuthModalOpen,
    logout,
    trips,
  } = useTripStore();

  const [name, setName] = useState(userProfile.name);
  const [email, setEmail] = useState(userProfile.email);
  const [homeCity, setHomeCity] = useState(userProfile.home_city);
  const [homeCurrency, setHomeCurrency] = useState(userProfile.home_currency);
  const [travelStyle, setTravelStyle] = useState(userProfile.travel_style);
  const [avatarUrl, setAvatarUrl] = useState(
    userProfile.avatar_url ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isUserProfileModalOpen) return;
    setName(userProfile.name);
    setEmail(userProfile.email);
    setHomeCity(userProfile.home_city);
    setHomeCurrency(userProfile.home_currency);
    setTravelStyle(userProfile.travel_style);
    setAvatarUrl(
      userProfile.avatar_url ||
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
    );
  }, [isUserProfileModalOpen, userProfile]);

  if (!isUserProfileModalOpen) return null;

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setAvatarUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name,
      email,
      home_city: homeCity,
      home_currency: homeCurrency,
      travel_style: travelStyle,
      avatar_url: avatarUrl,
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setUserProfileModalOpen(false);
    }, 700);
  };

  const handleSwitchAccount = () => {
    setUserProfileModalOpen(false);
    setAuthModalOpen(true);
  };

  const handleLogout = () => {
    logout();
    setUserProfileModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setUserProfileModalOpen(false)}
    >
      <div
        className="bg-bg-surface border border-border-subtle rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-border-subtle flex items-center justify-between bg-gradient-to-r from-bg-elevated to-bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-accent-teal via-accent-cyan to-accent-gold text-bg-primary flex items-center justify-center font-bold shadow-md">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary font-display flex items-center gap-2">
                <span>Traveler Profile & Passport</span>
                <span className="text-[10px] bg-accent-gold/20 text-accent-gold font-mono px-2 py-0.5 rounded-full border border-accent-gold/30">
                  {userProfile.loyalty_tier || "Explorer Gold"}
                </span>
              </h3>
              <p className="text-xs text-text-muted">
                {trips.length} saved journeys on this account
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUserProfileModalOpen(false)}
            className="p-1 rounded-xl text-text-muted hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          {/* Avatar Section */}
          <div className="flex items-center gap-4 bg-bg-elevated/40 p-3 rounded-2xl border border-border-subtle">
            <div className="relative group">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-accent-cyan/60 bg-bg-elevated shadow-md">
                <img
                  src={avatarUrl}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-1.5 rounded-full bg-accent-cyan text-bg-primary shadow hover:scale-110 transition-transform"
                title="Change Photo"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarFileChange}
                accept="image/*"
                className="hidden"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="font-bold text-sm text-text-primary truncate">
                  {name}
                </span>
                <span className="text-[10px] text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded flex items-center gap-1 border border-emerald-800/40 shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  Verified
                </span>
              </div>
              <p className="text-[11px] text-text-muted truncate">{email}</p>
            </div>
          </div>

          <div>
            <label className="text-text-muted block mb-1 font-semibold">Your Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
              placeholder="e.g. Prince Kumar"
              required
            />
          </div>

          <div>
            <label className="text-text-muted block mb-1 font-semibold">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
              placeholder="e.g. user@travelvoice.ai"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                <MapPin className="w-3 h-3 text-amber-400" />
                <span>Home Base City</span>
              </label>
              <input
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
                placeholder="e.g. New Delhi"
              />
            </div>

            <div>
              <label className="text-text-muted block mb-1 font-semibold">Home Currency</label>
              <select
                value={homeCurrency}
                onChange={(e) => setHomeCurrency(e.target.value)}
                className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none font-mono"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED (د.إ)</option>
                <option value="JPY">JPY (¥)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-text-muted block mb-1 font-semibold">Preferred Travel Pace</label>
            <select
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value as any)}
              className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
            >
              <option value="balanced">Balanced Sightseeing & Culture</option>
              <option value="relaxed">Relaxed & Leisurely</option>
              <option value="fast_paced">Fast-Paced Explorer</option>
              <option value="budget">Backpacker & Budget Friendly</option>
              <option value="luxury">Luxury Comfort & 5★ Stays</option>
            </select>
          </div>

          {/* Account Actions Bar */}
          <div className="pt-2 flex items-center justify-between border-t border-border-subtle text-xs">
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="text-accent-cyan hover:underline flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register / Switch Account</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="text-rose-400 hover:underline flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-border-subtle flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setUserProfileModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-bg-elevated hover:bg-bg-primary text-text-secondary text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-accent-cyan hover:bg-accent-cyan/90 text-bg-primary text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Profile Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
