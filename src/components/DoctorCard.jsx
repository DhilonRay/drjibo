import React from 'react';
import { Star, Video, Clock, Globe } from 'lucide-react';

export default function DoctorCard({ doctor, onBook, onVideoCall }) {
  return (
    <article className="doctor-card">
      <div className="doctor-card-top">
        <img
          className="doctor-photo"
          src={doctor.photo}
          alt={doctor.name}
          width="72"
          height="72"
          loading="lazy"
          decoding="async"
        />
        <div>
          <h3 className="doctor-name">{doctor.name}</h3>
          <div className="doctor-credentials">{doctor.credentials}</div>
          <div className="doctor-specialty">{doctor.specialty}</div>
        </div>
      </div>

      <p className="doctor-bio">{doctor.bio}</p>

      <div className="doctor-meta-row">
        <span className="doctor-meta-item">
          <Star size={14} fill="#E8A838" color="#E8A838" aria-hidden="true" />
          <strong>{doctor.rating}</strong> ({doctor.reviewsCount})
        </span>
        <span className="doctor-meta-item">
          <Clock size={14} aria-hidden="true" />
          {doctor.experienceYears} yrs exp.
        </span>
        <span className="doctor-meta-item">
          <Globe size={14} aria-hidden="true" />
          {doctor.languages.join(', ')}
        </span>
      </div>

      <div className="doctor-footer">
        <div className="doctor-fee">
          <strong>৳{doctor.feeBdt}</strong>
          <span className={doctor.availableToday ? '' : 'muted'}>{doctor.nextSlot}</span>
        </div>

        <div className="doctor-actions">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onVideoCall(doctor)}
            aria-label={`Start video call with ${doctor.name}`}
          >
            <Video size={14} aria-hidden="true" />
            <span>Call</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onBook(doctor)}
          >
            Book
          </button>
        </div>
      </div>
    </article>
  );
}
