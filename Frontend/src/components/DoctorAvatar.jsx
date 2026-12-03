const AVATAR_MAP = {
  meera: "/images/doctor-meera.jpg",
  rajesh: "/images/doctor-rajesh.jpg",
  priya: "/images/doctor-priya.jpg",
  siddhant: "/images/patient-siddhant.jpg",
};

export function DoctorAvatar({ id = "meera", name = "Doctor", size = 56, rounded = "14px" }) {
  const src = AVATAR_MAP[id] || AVATAR_MAP.meera;
  return (
    <img
      src={src}
      alt={name}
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
