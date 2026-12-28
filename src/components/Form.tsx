import CategoryPicker from "@/components/admin/CategoryPicker";
import KeywordPicker from "@/components/admin/KeywordPicker";
import React, { useEffect, useState } from "react";
import Button from "./Button";
import dynamic from "next/dynamic"
import { parseDocument } from "@/lib/rich-text"
const SlateEditor = dynamic(() => import("@/components/SlateEditor"), { ssr: false, loading: () => <p className="p-4">Loading editor…</p> })
import { useRouter } from "next/router";
import Select from 'react-select'



interface FormProps {
  fields: any[];
  onChangeFields: (data: any) => void;
  edit?: any;
  onClose?: VoidFunction;
  onSubmit: (e: React.FormEvent) => string | void;
  submitBtnName?: string;
  editorPageScroll?: boolean;
}

function Form({
  fields,
  onChangeFields,
  edit,
  onClose,
  onSubmit,
  submitBtnName,
  editorPageScroll = false,
}: FormProps) {
  const [formData, setFormData] = useState<any>(edit ? edit : {});
  const [loading, setLoading] = useState<boolean>(false);
  const router = useRouter()


  const slugConfig = fields.find(f => typeof f === "string" && f.startsWith("slug@"));
  const sourceFieldName = slugConfig?.split("@")[1];
  // Keep saved URLs stable. New posts follow the title until manually customized.
  const [customSlug, setCustomSlug] = useState(Boolean(edit?.slug));
  const slugFromTitle = (title: string) => title.normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "").trim().replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/[\s-]+/g, "-").replace(/^-|-$/g, "");

  const onChange = (e: any) => {
    const { name, value } = e.target;
    if (name === "slug") setCustomSlug(true);
    setFormData((prev: any) => ({
      ...prev,
      [name]: value,
      ...(name === sourceFieldName && !customSlug ? { slug: slugFromTitle(value) } : {}),
    }));
  };

  useEffect(() => {
    onChangeFields(formData);
  }, [formData]);

  const handleOnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = onSubmit(e);

    if (res === "success" || res === "failed") {
      setLoading(false);
    } else {
      setTimeout(() => {
        setLoading(false);
      }, 1000);
    }
  };


  return (
    <form className="flex w-full min-w-0 max-w-full flex-col gap-4" onSubmit={handleOnSubmit}>
      {fields?.map((field, index) => {
        if (field === "parentCategory" || field === "blogCategory") {
          const parent = field === "parentCategory";
          const key = parent ? "parent" : "topic";
          const value = formData[key];
          return <CategoryPicker key={field} parent={parent} id={formData._id} value={value?._id ?? value ?? ""} onChange={next => setFormData((prev: any) => ({ ...prev, [key]: next }))} />;
        }
        if (field === "blogKeywords") {
          return <KeywordPicker key={field} ids={formData.keywords || []} onChange={keywords => setFormData((prev: any) => ({ ...prev, keywords }))} />;
        }
        if (field === "description") {
          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field.split("_").join(" ").toUpperCase()}
              </label>
              
              <div className="min-w-0 max-w-full bg-white dark:bg-black rounded-md">
                <SlateEditor
                  pageScroll={editorPageScroll}
                  value={parseDocument(formData.description)}
                  onChange={(value:any)=>{
                    setFormData((prev:any)=>({
                      ...prev,
                      'description': JSON.stringify(value)
                    }))
                  }}
                  
                />
              </div>
            </div>
          );
        } else if(field?.split("@")[0]==="slug"){
          

          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field?.split("@")[0]}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field?.split("@")[0].toUpperCase()}
              </label>
              <input
                id={field?.split("@")[0]}
                type="text"
                name={field?.split("@")[0]}
                placeholder={`Type ${field?.split("@")[0]}`}
              
                value={formData.slug || ""}
                onChange={onChange}
                aria-describedby="slug-help"
           
                className="bg-white dark:bg-gray-700 block w-full rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-blue-500 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"

              />
              <div id="slug-help" className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <span>{customSlug ? "Custom URL. Title changes will keep this slug." : "Generated from the title. Edit to customize your URL."}</span>
                <button type="button" onClick={() => {
                  setCustomSlug(false);
                  setFormData((prev: any) => ({ ...prev, slug: slugFromTitle(prev[sourceFieldName] || "") }));
                }} className="font-medium text-[#62744b] underline-offset-4 hover:underline">
                  Generate from title
                </button>
              </div>
            </div>
          );

        } else if (field?.split("*")[1]?.split(">")[0] === "select") {
          return (
            <div key={index} className="flex flex-col gap-2 bg-white dark:bg-gray-700 rounded-md p-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field?.split("*")[0]?.split("_")?.join(" ")?.toUpperCase()}
              </label>

              <select
                id={field?.split("*")[0]}
                name={field?.split("*")[0]}
                value={formData?.[field?.split("*")[0]] || ""}
                onChange={onChange}
                className="block rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-slate-400 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"
              >
                <option value="" disabled>Select a option</option>

                {field
                  ?.split(">")[1]
                  ?.split(",")
                  ?.map((option: any, index: number) => {
                    const [value, label] = option.split(":");
                    return(
                    <option key={index} value={value}>
                      {label}
                    </option>
                  )})}
              </select>
            </div>
          );
        } else if(field.split("*")[1]?.split(">")[0] === "multiselect") {

          return(
            <div>
              <div key={index} className="flex flex-col gap-2 bg-white dark:bg-gray-700 rounded-md p-2">
                <label
                  htmlFor={field}
                  className="text-sm font-medium text-slate-500 dark:text-slate-300"
                >
                  {field?.split("*")[0]?.split("_")?.join(" ")?.toUpperCase()}
                </label>

                <Select 
                  isMulti
                  options={field
                  ?.split(">")[1]
                  ?.split(",")
                  ?.map((option: any, index: number) => {
                    const [value, label] = option.split(":");
                    return{value: [value], label: label}
                  })}
                  onChange={(item)=>setFormData((prev: any)=>({...prev, keywords: item.map((v:any )=>({_id: v.value[0]}))}))}
                />
              </div>
            </div>
          )
        } else if (field.split("*")[1] === "number") {
          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field?.split("*")[0]?.split("_")?.join(" ")?.toUpperCase()}
              </label>
              <input
                id={field}
                type="number"
                name={field?.split("*")[0]}
                placeholder={`Type ${field
                  ?.split("*")[0]
                  ?.split("_")
                  ?.join(" ")}`}
                value={formData?.[field?.split("*")[0]] || ""}
                onChange={onChange}
                className="bg-white block rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-slate-400 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"
              />
            </div>
          );
        } else if (field.split("*")[1] === "date") {
          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field?.split("*")[0]?.split("_")?.join(" ")?.toUpperCase()}
              </label>
              <input
                id={field}
                type="date"
                name={field?.split("*")[0]}
                placeholder={`Type ${field
                  ?.split("*")[0]
                  ?.split("_")
                  ?.join(" ")}`}
                value={formData?.[field?.split("*")[0]] || ""}
                onChange={onChange}
                className="bg-white block w-full rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-slate-400 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"
              />
            </div>
          );
        } else if(field.includes("{") && field.includes("}")){


          const onChangeSubField = (e:any) => {
            const { name, value } = e.target;
            const mainField = field.split("{")[0];
            const subField = name;

            setFormData((prev:any) => ({
              ...prev,
              [mainField]: {
                ...prev[mainField],
                [subField]: value
              }
            }))
          }
          
          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field?.split("{")[0]?.split("_")?.join(" ")?.toUpperCase()}
              </label>

              {field
                  ?.split("{")[1]
                  ?.split("}")[0]
                  ?.split(",")
                  ?.map((subField: any, index: number) => {
                    return(
                    <input 
                      key={index}
                      type="text"
                      name={subField}
                      placeholder={`Type ${subField.split("_").join(" ")}`}
                      value={formData?.[field.split("{")[0]]?.[subField] || ""}
                      onChange={onChangeSubField}
                      className="bg-white block rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-slate-400 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"
                    />
                  )})}
            </div>
          );

        } else {
          return (
            <div key={index} className="flex flex-col gap-2">
              <label
                htmlFor={field}
                className="text-sm font-medium text-slate-500 dark:text-slate-300"
              >
                {field.split("_").join(" ").toUpperCase()}
              </label>
              <input
                id={field}
                type="text"
                name={field}
                placeholder={`Type ${field.split("_").join(" ")}`}
                value={formData?.[field] || ""}
                onChange={onChange}
                className="bg-white dark:bg-gray-700 block w-full rounded-md  px-3 py-1.5 text-base text-slate-900 dark:text-slate-50 outline-1 -outline-offset-1 outline-blue-500 placeholder:text-gray-400 focus:outline-2 focus:-outline-offset-2 focus:outline-blue-500 sm:text-sm/6"
              />
            </div>
          );
        }
      })}

      <div className="mt-4 flex gap-4 justify-end">
        <Button type="DangerOutline" onClick={()=>router.push(`/admin/blog`)}>
          Cancel
        </Button>
        <Button type="Normal" submit>
          {loading ? (
            <div className="spinner"></div>
          ) : (
            <div>{submitBtnName ? submitBtnName : "Submit"}</div>
          )}
        </Button>
      </div>
    </form>
  );
}

export default Form;
