// pages/index.js
import Chat from "../components/Chat";
import "bootstrap/dist/css/bootstrap.min.css";

export default function Home() {
  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card">
            <div className="card-body">
              <Chat />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}