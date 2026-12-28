import { RecordControls, useRecordList } from "@/components/admin/RecordList";
import React, { useState } from "react";
import { useRouter } from "next/router";
import moment from "moment";
import { IoEyeOutline } from "react-icons/io5";
import { MdDelete } from "react-icons/md";
import { CiEdit } from "react-icons/ci";

import AdminLayout from "../_layout";
import Table, { ColumnsProps } from "@/components/Table";
import Button from "@/components/Button";
import DeleteConsent from "@/components/admin/deleteConsent";
import ContentView from "@/components/admin/contentView";


export default function Keyword() {
  const router = useRouter();

  const list = useRecordList("keywords");
  const [view, setView] = useState<string | null>(null);
  const [dlt, setDlt] = useState<any>(null);

  const handleCreate = () => {
    router.push("/admin/keywords/create");
  };


  const columns: ColumnsProps[] = [
    {
      label: "Name",
      accessor: "name",
      render: (item: any) => <div>{item.name || "-"}</div>,
    },
    {
      label: "Slug",
      accessor: "slug",
      render: (item: any) => <div>{item.slug || "-"}</div>,
    },
    {
      label: "Date",
      accessor: "date",
      render: (item: any) => (
        <div>
          {item.date ? moment(item.date).format("hh:mm A, DD MMM YYYY") : "-"}
        </div>
      ),
    },
    {
      label: "Action",
      accessor: "action",
      render: (item: any) => (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            title="View"
            className="transition hover:text-blue-500"
            onClick={() => setView(item.slug)}
          >
            <IoEyeOutline size={18} />
          </button>

          <button
            type="button"
            title="Edit"
            className="transition hover:text-blue-500"
            onClick={() => router.push(`/admin/keywords/${item.slug}/edit`)}
          >
            <CiEdit size={20} />
          </button>

          <button
            type="button"
            title="Delete"
            className="transition hover:text-red-500"
            onClick={() => setDlt(item)}
          >
            <MdDelete size={18} className="text-red-500" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Keywords</h2>

        <Button type="Normal" onClick={handleCreate}>
          Add Keyword
        </Button>
      </div>

      <RecordControls list={list} />
      <Table columns={columns} data={list.items} loading={list.status === "Loading…"} />

      {view && (
        <ContentView
          isOpen={Boolean(view)}
          onClose={() => setView(null)}
          id={view as any}
          name="keywords"
        />
      )}

      {dlt && (
        <DeleteConsent
          isOpen={Boolean(dlt)}
          onClose={() => setDlt(null)}
          item={dlt}
          name="keyword"
          refresh={list.refresh}
        />
      )}
    </AdminLayout>
  );
}
