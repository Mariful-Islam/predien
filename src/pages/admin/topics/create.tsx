import React, { use, useState } from "react";
import AdminLayout from "../_layout";
import Form from "@/components/Form";
import { useRouter } from "next/router";
import { FaArrowLeft, FaChevronLeft } from "react-icons/fa";




function Create() {
  const router = useRouter();
  const [error, setError] = React.useState("");
  const [formData, setFormData] = useState<any>();


  const handleCreate = (e: any) => {
    e.preventDefault();

    setError("");
    fetch(`/api/topics`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
      cache: "no-cache",
    })
      .then(async res => {
        if (!res.ok) throw new Error((await res.json()).message);
        router.push("/admin/topics");
      })
      .catch(error => setError(error.message));
  };

  const fields = ["name", "slug@name", "short_description", "parentCategory", "meta{title,description,keywords}" ];

  
  return (
    <AdminLayout>
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}

      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push("/admin/topics")}
          className="text-blue-500 ring-blue-500 hover:ring-b flex items-center gap-2"
        >
          <FaArrowLeft />


        </button>

        <h3 >Create Category</h3>
      </div>

      <Form
        fields={fields}
        onChangeFields={(data) =>
          setFormData((prev: any) => ({ ...prev, ...data }))
        }
        onSubmit={handleCreate}
        submitBtnName="Create"
      />





    </AdminLayout>
  );
}

export default Create;
