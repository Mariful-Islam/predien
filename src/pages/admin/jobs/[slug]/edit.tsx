import { Skeleton } from "@/components/ui/skeleton";
import React from "react";
// 1. Changed import from 'next/navigation' to 'next/router'
import { useRouter } from "next/router";
import AdminLayout from "../../_layout";
import Form from "@/components/Form";
import Button from "@/components/Button";
import { BsChevronBarLeft } from "react-icons/bs";
import { FaChevronLeft } from "react-icons/fa";

const API_URL = process.env.NODE_ENV === "production" ? "https://predien.vercel.app" : "http://localhost:3000"


function Edit() {
  // 2. Initialize the Pages Router
  const router = useRouter();
  // 3. Extract slug from router.query
  const { slug } = router.query;

  const [formData, setFormData] = React.useState<any>();

  // 4. Wrapped getBlog in useCallback or passed slug as an argument
  // to prevent dependency array issues in useEffect
  const getBlog = (currentSlug: string) => {
    fetch(`${API_URL}/api/jobs/${currentSlug}`)
      .then((res) => res.json())
      .then((data) => {
        setFormData(data);
      })
      .catch((e) => console.log(e));
  };

  React.useEffect(() => {
    // Next.js Pages router query object might be empty on initial render.
    // We ensure slug exists and is a string before fetching.
    if (slug && typeof slug === "string") {
      getBlog(slug);
    }
  }, [slug]);


  const handleUpdate = () => {
    fetch(`${API_URL}/api/jobs/${slug}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    })
      .then((res) => res.json())
      .then((data) => {
        // 5. Navigate to the blogs list page after successful update
        router.push("/admin/jobs");
      })
      .catch((e) => console.log(e));
  };

  return (
    <AdminLayout>
      <button
        onClick={() => router.push(`/admin/jobs`)}
        className="text-blue-500 ring-blue-500 hover:ring-b flex items-center gap-2 mb-4"
      >
        <FaChevronLeft /> {formData?.job_title || "Back"}
      </button>

      <div className="mt-4">
        {formData ? (
          <Form
            fields={[
              "job_title",
              "slug@job_title",
              "salary_range",
              "vacancy",
              "duration",
              "location",
              "description",
              "meta{title,description,keywords}",
            ]}
            edit={formData}
            onChangeFields={(data) =>
              setFormData((prev: any) => ({ ...prev, ...data }))
            }
            onSubmit={handleUpdate}
            submitBtnName="Update"
          />
        ) : (
          <div role="status" aria-label="Loading form" className="space-y-5"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-48 w-full" /></div>
        )}
      </div>
    </AdminLayout>
  );
}

export default Edit;
