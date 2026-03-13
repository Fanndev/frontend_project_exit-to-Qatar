import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      <div className=" min-h-screen flex flex-col justify-center items-center border">
        <h1>Ini Landing Page</h1>
        <Link
          to="/admin/login"
          className="border px-5 py-1 rounded-xl w-2/10 text-center hover:bg-[#8D1B3D]"
        >
          Login
        </Link>
      </div>
    </>
  );
}
