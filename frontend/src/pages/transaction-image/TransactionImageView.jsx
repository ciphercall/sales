import React, { useEffect, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { toast } from "react-toastify";

import TransactionImageService from "@/services/TransactionImageService.js";

const service = new TransactionImageService();

function Item({ label, value }) {
  return (
    <div className="rounded border border-slate-300 bg-transparent p-3 dark:border-slate-700">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">
        {label}
      </div>

      <div className="mt-1 break-all text-sm font-medium">{value ?? "-"}</div>
    </div>
  );
}

export default function TransactionImageView() {
  const { id } = useParams();

  const navigate = useNavigate();

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await service.getOne(id);

        setData(response);
      } catch (error) {
        toast.error("Failed to load record");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this transaction image?")) {
      return;
    }

    try {
      await service.delete(id);

      toast.success("Deleted successfully");

      navigate("/transaction-images");
    } catch (error) {
      toast.error("Delete failed");
    }
  };

  if (loading) {
    return <div className="py-10 text-center">Loading...</div>;
  }

  if (!data) {
    return <div>Record not found.</div>;
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-2 dark:border-slate-700">
        <div>
          <h1 className="text-lg font-semibold">Transaction Image Details</h1>

          <p className="text-[11px] text-slate-400">
            {data.transaction_id || `Record #${data.id}`}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/transaction-images-edit/${id}`)}
            className="rounded bg-amber-500 px-3 py-1.5 text-xs text-white"
          >
            Edit
          </button>

          <button
            onClick={handleDelete}
            className="rounded bg-red-600 px-3 py-1.5 text-xs text-white"
          >
            Delete
          </button>

          <button
            onClick={() => navigate("/transaction-images")}
            className="rounded bg-slate-600 px-3 py-1.5 text-xs text-white"
          >
            Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Image */}
        <div className="rounded-lg border border-slate-300 p-3 dark:border-slate-700 xl:col-span-4">
          <h3 className="mb-3 text-sm font-semibold">Captured Image</h3>

          {data.image_url ? (
            <a href={data.image_url} target="_blank" rel="noreferrer">
              <img
                src={data.image_url}
                alt=""
                className="max-h-[450px] w-full rounded object-contain"
              />
            </a>
          ) : (
            <div className="flex h-[300px] items-center justify-center rounded bg-slate-100 text-sm text-slate-400 dark:bg-slate-900/30">
              No Image
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-3 xl:col-span-8">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Item label="ID" value={data.id} />

            <Item label="Transaction ID" value={data.transaction_id} />

            <Item label="Camera No" value={data.camera_no} />

            <Item label="Captured At" value={data.captured_at} />

            <Item label="Weighing ID" value={data.weighing_id} />

            <Item label="Sector ID" value={data.sector_id} />

            <Item label="Mode" value={data.mode} />

            <Item label="Ingest Status" value={data.ingest_status} />

            <Item label="Storage" value={data.storage_backend} />

            <Item label="Content Type" value={data.content_type} />

            <Item label="Size Bytes" value={data.size_bytes} />

            <Item label="Created At" value={data.created_at} />
          </div>

          <div className="rounded border border-slate-300 p-3 dark:border-slate-700">
            <div className="text-[10px] uppercase text-slate-400">
              Image Path
            </div>

            <div className="mt-1 break-all text-xs">
              {data.image_path || "-"}
            </div>
          </div>

          <div className="rounded border border-slate-300 p-3 dark:border-slate-700">
            <div className="text-[10px] uppercase text-slate-400">
              SHA-256 Checksum
            </div>

            <div className="mt-1 break-all font-mono text-xs">
              {data.checksum_sha256 || "-"}
            </div>
          </div>

          <div className="rounded border border-slate-300 p-3 dark:border-slate-700">
            <div className="mb-2 text-[10px] uppercase text-slate-400">
              Extra Meta
            </div>

            <pre className="overflow-auto rounded bg-slate-100 p-3 text-xs dark:bg-slate-900/50">
              {JSON.stringify(data.extra_meta || {}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
