"use client";

// Technology: React User/Doctor Profile Avatar Component
const AVATAR_MAP = {
  meera: "/images/doctor-meera.jpg",
  rajesh: "/images/doctor-rajesh.jpg",
  priya: "/images/doctor-priya.jpg",
  siddhant: "/images/patient-siddhant.jpg",
};

// React UI component (DoctorAvatar) rendering part of DoctorAvatar.
export function DoctorAvatar({ id = "meera", name = "Doctor", size = 56, rounded = "14px" }) {
  const src = AVATAR_MAP[id] || AVATAR_MAP.meera;
  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        objectFit: "cover",
        objectPosition: "top center",
        border: "1px solid #d7e6f2",
        flexShrink: 0,
      }}
    />
  );
}
