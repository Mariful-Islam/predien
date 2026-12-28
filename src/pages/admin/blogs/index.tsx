import Spinner from "@/components/Spinner";
import { RecordControls, RecordPagination, useRecordList } from "@/components/admin/RecordList";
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
  const list = useRecordList("blogs");
  const blogs = list.items;
  const [View, setView] = useState<any>(null);
  const [dlt, setDlt] = useState<any>(null)
  
  const [isOpenBlogCreateForm, setIsOpenBlogCreateForm] =
    useState<boolean>(false);

  const handleCreate = () => {
    router.push('/admin/blogs/create')
  };


  const handleEdit = (slug: string) => {
    router.push(`/admin/blogs/${slug}/edit`)
  }


  const columns: ColumnsProps[] = [
    // {
    //   label: "ID",
    //   accessor: "_id",
    //   render: (item) => <div>{item._id}</div>,
    // },
    {
      label: "Title",
      accessor: "title",
      render: (e) => (
        <div>
          {e.title.split(" ").slice(0, 5).join(" ")}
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
              onClick={() => handleEdit(item?.slug)}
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
          Blog
        </h2>
        <Button type="Normal" onClick={handleCreate}>
          Write Blog
        </Button>
      </div>
      <RecordControls list={list} separatePagination />
      {list.status === "Loading…"
        ? <div className="grid min-h-56 place-items-center"><Spinner label="Loading articles…" /></div>
        : <Table columns={columns} data={blogs} />}
      <RecordPagination list={list} />

      {View && (
        <ContentView
          isOpen={View ? true : false}
          onClose={() => setView(null)}
          id={View}
          name="blogs"
        />
      )}

      {dlt && (
        <DeleteConsent
          isOpen={dlt ? true : false}
          onClose={()=>setDlt(null)}
          item={dlt}
          name="blog"
          refresh={fetchblogs}
        />
      )}



      {isOpenBlogCreateForm && (
        <BlogForm
          isOpen={isOpenBlogCreateForm}
          onClose={handleCreate}
          title="Create Blog"
          refresh={fetchblogs}
        />
      )}
    </AdminLayout>
  );
}
