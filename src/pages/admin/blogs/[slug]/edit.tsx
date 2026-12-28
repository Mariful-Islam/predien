import BacklinkReport from "@/components/admin/BacklinkReport";
import Spinner from "@/components/Spinner";
import React from "react";
// 1. Changed import from 'next/navigation' to 'next/router'
import { useRouter } from "next/router";
import AdminLayout from "../../_layout";
import Form from "@/components/Form";
import Button from "@/components/Button";
import { BsChevronBarLeft } from "react-icons/bs";
import { FaChevronLeft } from "react-icons/fa";



function Edit() {
  // 2. Initialize the Pages Router
  const router = useRouter();
  // 3. Extract slug from router.query
  const { slug } = router.query;

  const [error, setError] = React.useState("");
  const [formData, setFormData] = React.useState<any>();

  // 4. Wrapped getBlog in useCallback or passed slug as an argument
  // to prevent dependency array issues in useEffect
  const getBlog = (currentSlug: string) => {
    fetch(`/api/blogs/${encodeURIComponent(currentSlug)}`)
      .then(async res => {
        if (!res.ok) throw new Error((await res.json()).message);
        return res.json();
      })
      .then((data) => {
        setFormData(data);
      })
      .catch(error => setError(error.message));
  };

  React.useEffect(() => {
    // Next.js Pages router query object might be empty on initial render.
    // We ensure slug exists and is a string before fetching.
    if (slug && typeof slug === "string") {
      getBlog(slug);
    }
  }, [slug]);


  const handleUpdate = () => {
    setError("");
    fetch(`/api/blogs/${encodeURIComponent(String(slug))}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    })
      .then(async res => {
        if (!res.ok) throw new Error((await res.json()).message);
        router.push("/admin/blogs");
      })
      .catch(error => setError(error.message));
  };





  return (
    <AdminLayout>
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}
      <button
        onClick={() => router.back()}
        className="text-blue-500 flex items-center gap-2 mb-4 text-sm border-b-2"
      >
        <FaChevronLeft /> {formData?.title ? formData?.title : "Back"}
      </button>

      <div className="mt-4">
        {formData ? (
          <Form
            fields={[
              "title",
              "slug@title",
              "description",
              "blogKeywords",
              "meta{title,description,keywords}",
              "blogCategory",
            ]}
            edit={formData}
            onChangeFields={(data) =>
              setFormData((prev: any) => ({ ...prev, ...data }))
            }
            onSubmit={handleUpdate}
            editorPageScroll
            submitBtnName="Update"
          />
        ) : (
          <div className="grid min-h-56 place-items-center"><Spinner label="Loading article…" /></div>
        )}
      </div>
      {typeof slug === "string" && formData && <BacklinkReport key={slug} slug={slug} />}
    </AdminLayout>
  );
}

export default Edit;
