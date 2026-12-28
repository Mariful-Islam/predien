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
import ProductForm from "@/components/admin/product/ProductForm";
import { useRouter } from "next/navigation";
import { CiEdit } from "react-icons/ci";

export default function Product() {
  const route = useRouter();
  const list = useRecordList("products");
  const blogs = list.items;
  const [View, setView] = useState<any>(null);
  const [dlt, setDlt] = useState<any>(null)
  
  const [isOpenForm, setIsOpenForm] =
    useState<boolean>(false);

  const handleCreateForm = () => {
    route.push("/admin/products/create")
  };

  const columns: ColumnsProps[] = [

    {
      label: "Name",
      accessor: "name",
      render: (e) => (
        <div>
          {e.name?.split(" ").slice(0, 5).join(" ")}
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
              onClick={() => route.push(`/admin/products/${item.slug}/edit`)}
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

  const fetchProducts = list.refresh;

  return (
    <AdminLayout>
      <div className="flex justify-end mb-6">
        <Button type="Normal" onClick={handleCreateForm}>
          Add Product
        </Button>
      </div>

      <RecordControls list={list} />
      <Table columns={columns} data={blogs} loading={list.status === "Loading…"} />

      {View && (
        <ContentView
          isOpen={View ? true : false}
          onClose={() => setView(null)}
          id={View}
          name="products"
        />
      )}

      {dlt && (
        <DeleteConsent
          isOpen={dlt ? true : false}
          onClose={()=>setDlt(null)}
          item={dlt}
          name="product"
          refresh={fetchProducts}
        />
      )}



      {isOpenForm && (
        <ProductForm
          isOpen={isOpenForm}
          onClose={handleCreateForm}
          title="Create Product"
          refresh={fetchProducts}
        />
      )}
    </AdminLayout>
  );
}
