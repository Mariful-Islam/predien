import { RecordControls, useRecordList } from "@/components/admin/RecordList";
import React, { useState } from "react";
import AdminLayout from "../_layout";
import Table, { ColumnsProps } from "@/components/Table";
import { IoEyeOutline } from "react-icons/io5";
import ContentView from "@/components/admin/contentView";
import Button from "@/components/Button";
import DeleteConsent from "@/components/admin/deleteConsent";
import BlogForm from "@/components/admin/blog/BlogForm";
import moment from "moment";
import { MdDelete } from "react-icons/md";
import Router, { useRouter } from "next/router";
import { CiEdit } from "react-icons/ci";

export default function Blog() {
  const router = useRouter();
  const list = useRecordList("topics");
  const blogs = list.items;
  const [View, setView] = useState<any>(null);
  const [dlt, setDlt] = useState<any>(null)
  

  const handleCreate = () => {
    router.push('/admin/topics/create')
  };

  const columns: ColumnsProps[] = [
    // {
    //   label: "ID",
    //   accessor: "_id",
    //   render: (item) => <div>{item._id}</div>,
    // },
    {
      label: "Name",
      accessor: "name",
      render: (e) => (
        <div>
          {e.name}
        </div>
      )
    },
    {
      label: "Slug",
      accessor: "slug",
      render: (e) => (
        <div>
          {e.slug}
        </div>
      )
    },
    // {
    //   label: "slug",
    //   accessor: "slug",
    // },
    {
      label: "date",
      accessor: "date",
      render: (e) => (
        <div>
          {moment(e.date).format('HH MM A, DD MMM YYYY')}
        </div>
      )
    },
    {
      label: "",
      accessor: "",
      render: (item: any) => (
        <div className="flex justify-center items-center gap-2">
          <button
            className=" hover:text-blue-500"
            onClick={() => setView(item.slug)}
          >
            <IoEyeOutline />
          </button>
          <button
              className=" hover:text-blue-500"
              onClick={() => router.push(`/admin/topics/${item.slug}/edit`)}
            >
              <CiEdit />
            </button>
          <button
            className=" hover:text-blue-500"
            onClick={() => setDlt(item)}
          >
            <MdDelete className="text-red-500"/>
          </button>
        </div>
      ),
    },
  ];

  const fetchblogs = list.refresh;

  return (
    <AdminLayout>
      <div className="flex justify-between mb-6">
        <h2>
          Topic
        </h2>
        <Button type="Normal" onClick={handleCreate}>
          Create
        </Button>
      </div>
      <RecordControls list={list} />
      <Table columns={columns} data={blogs} loading={list.status === "Loading…"} />

      {View && (
        <ContentView
          isOpen={View ? true : false}
          onClose={() => setView(null)}
          id={View}
          name="topics"
        />
      )}

      {dlt && (
        <DeleteConsent
          isOpen={dlt ? true : false}
          onClose={()=>setDlt(null)}
          item={dlt}
          name="topic"
          refresh={fetchblogs}
        />
      )}




    </AdminLayout>
  );
}
