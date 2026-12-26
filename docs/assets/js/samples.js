const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
 folderPlus:'M3 20h18V7H11L9 4H3zM12 10v7m-3.5-3.5h7',
 chart:'M3 3v18h18M8 16v-4m5 4V5m5 11V9',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 library:'M3 3h4v18H3zM10 3h3v18h-3zM15 5l4-1 4 16-4 1z',
 restart:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 flag:'M5 21V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
 plus:'M12 5v14M5 12h14',
 upload:'M12 16V3m-5 5 5-5 5 5M3 14v6h18v-6',
 shield:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM8 12l3 3 5-6',
 net:'M8 2h8v6H8zM2 16h7v6H2zM15 16h7v6h-7zM12 8v4M5 16v-4h14v4',
 book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 arrow:'m9 6 6 6-6 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
const mockExam={
  "title": "General IT Mock Exam",
  "questions": [
    {
      "topic": "Networking",
      "question": "A laptop can reach a web server by IP address, but the server’s name won’t resolve. Which service should you check first?",
      "options": [
        {
          "text": "DHCP",
          "explanation": "DHCP assigns network settings. The laptop already has enough connectivity to reach the server by IP."
        },
        {
          "text": "DNS",
          "explanation": "The failure happens when the laptop needs to look up the server’s name."
        },
        {
          "text": "NTP",
          "explanation": "NTP synchronizes clocks. It does not look up host addresses."
        },
        {
          "text": "SMTP",
          "explanation": "SMTP transfers email between mail systems."
        }
      ],
      "answer": 1,
      "explanation": "DNS translates names into IP addresses. Testing the same server by both name and address helps isolate a name resolution problem.",
      "ar": "يحوّل نظام أسماء النطاقات DNS الأسماء إلى عناوين IP. نجاح الاتصال بالعنوان فقط يشير إلى مشكلة في حل الأسماء."
    },
    {
      "topic": "Hardware",
      "question": "A designer opens several large projects at once. Memory usage reaches 99%, and the computer starts paging heavily to disk. Which upgrade directly addresses the bottleneck?",
      "options": [
        {
          "text": "A higher-resolution monitor",
          "explanation": "Screen resolution changes the display, not the amount of working memory."
        },
        {
          "text": "A larger storage drive",
          "explanation": "More drive space increases storage capacity but leaves the memory shortage in place."
        },
        {
          "text": "More RAM",
          "explanation": "The projects can stay in working memory together, reducing paging."
        },
        {
          "text": "A faster network adapter",
          "explanation": "A network upgrade affects data transfers between devices, not local memory pressure."
        }
      ],
      "answer": 2,
      "explanation": "RAM holds the working data of running programs. When the active data exceeds available RAM, moving pages to and from storage can slow the computer down.",
      "ar": "تحتفظ ذاكرة RAM ببيانات البرامج النشطة. زيادتها تقلل الحاجة إلى نقل البيانات بين الذاكرة والقرص."
    },
    {
      "topic": "Operating systems",
      "question": "An application has stopped responding. Which tool lets you identify its running process and end it without restarting the computer?",
      "options": [
        {
          "text": "Process manager",
          "explanation": "You can select the unresponsive process and end it directly."
        },
        {
          "text": "Disk partition editor",
          "explanation": "A partition editor changes how storage space is divided."
        },
        {
          "text": "File compression utility",
          "explanation": "Compression tools reduce file size."
        },
        {
          "text": "Boot manager",
          "explanation": "A boot manager selects an operating system during startup."
        }
      ],
      "answer": 0,
      "explanation": "An operating system tracks each running instance of a program as a process. A process manager can end one process while other programs keep running.",
      "ar": "يدير نظام التشغيل البرامج النشطة كعمليات منفصلة، ويمكن لمدير العمليات إنهاء عملية واحدة دون إعادة تشغيل الجهاز."
    },
    {
      "topic": "Storage",
      "question": "A laptop needs a storage device with no moving parts that keeps files when power is off. Which device meets both requirements?",
      "options": [
        {
          "text": "RAM module",
          "explanation": "Ordinary system RAM loses its contents when power is removed."
        },
        {
          "text": "Mechanical hard drive",
          "explanation": "A hard drive retains files, but its platters spin."
        },
        {
          "text": "CPU cache",
          "explanation": "CPU cache is volatile and designed for short-term access by the processor."
        },
        {
          "text": "Solid-state drive (SSD)",
          "explanation": "Flash storage meets both the persistence and mechanical requirements."
        }
      ],
      "answer": 3,
      "explanation": "A solid-state drive stores files in nonvolatile flash memory. It retains data without power and uses no spinning platters.",
      "ar": "يخزن قرص SSD البيانات في ذاكرة فلاش غير متطايرة، فتظل محفوظة دون كهرباء ولا يحتاج إلى أجزاء متحركة."
    },
    {
      "topic": "Databases",
      "question": "Two customers have the same name. Which database feature ensures each customer row has a unique, nonempty identifier?",
      "options": [
        {
          "text": "A default value",
          "explanation": "A default supplies a value when one is omitted, but many rows can receive the same default."
        },
        {
          "text": "A primary key on customer ID",
          "explanation": "The database enforces uniqueness and rejects a missing key."
        },
        {
          "text": "A sort on customer name",
          "explanation": "Sorting changes the order of rows without enforcing uniqueness."
        },
        {
          "text": "A foreign key to a city table",
          "explanation": "Many customers can refer to the same city."
        }
      ],
      "answer": 1,
      "explanation": "A primary key must be unique and cannot be null. An assigned customer ID can distinguish people even if they share a name.",
      "ar": "يجب أن يكون المفتاح الأساسي فريدًا ولا يقبل قيمة NULL، لذلك يمكنه تمييز العملاء حتى لو تطابقت أسماؤهم."
    },
    {
      "topic": "Networking",
      "question": "An office printer is on another IP subnet. With no more specific route available, where does a workstation send the packet first?",
      "options": [
        {
          "text": "The DNS resolver",
          "explanation": "A resolver looks up names. It does not forward the print job."
        },
        {
          "text": "The DHCP server",
          "explanation": "DHCP can tell clients which gateway to use, but assigning settings is different from routing packets."
        },
        {
          "text": "The default gateway",
          "explanation": "The workstation uses its default route to reach the remote network."
        },
        {
          "text": "The local loopback interface",
          "explanation": "Loopback traffic stays on the workstation itself."
        }
      ],
      "answer": 2,
      "explanation": "The default gateway forwards traffic to destinations outside the local subnet when no more specific route matches.",
      "ar": "توجّه البوابة الافتراضية حركة البيانات إلى خارج الشبكة الفرعية المحلية عند عدم وجود مسار أكثر تحديدًا."
    },
    {
      "topic": "Data recovery",
      "question": "A document was overwritten this morning. You need the exact version saved yesterday. Which resource is most useful?",
      "options": [
        {
          "text": "A versioned backup from yesterday",
          "explanation": "It contains the earlier content you need."
        },
        {
          "text": "A mirror containing only the latest files",
          "explanation": "A current mirror can already contain the overwritten document."
        },
        {
          "text": "An empty recycle bin",
          "explanation": "A recycle bin does not provide a history of file edits."
        },
        {
          "text": "A shortcut to the current document",
          "explanation": "A shortcut points to the same file rather than storing an earlier copy."
        }
      ],
      "answer": 0,
      "explanation": "Versioned backups retain earlier snapshots. Restoring the snapshot from before the overwrite recovers the previous content.",
      "ar": "تحتفظ النسخ الاحتياطية ذات الإصدارات بنسخ سابقة، ويمكن استعادة نسخة الأمس قبل استبدال الملف."
    },
    {
      "topic": "Cloud computing",
      "question": "A team uses a browser-based spreadsheet. The provider runs the application, installs updates and manages the servers. Which service model is the team using?",
      "options": [
        {
          "text": "Infrastructure as a Service (IaaS)",
          "explanation": "IaaS provides infrastructure such as virtual machines for customers to manage."
        },
        {
          "text": "Platform as a Service (PaaS)",
          "explanation": "PaaS gives developers a managed environment for deploying their own applications."
        },
        {
          "text": "On-premises hosting",
          "explanation": "The provider runs the servers here, not the team’s own IT department."
        },
        {
          "text": "Software as a Service (SaaS)",
          "explanation": "The team consumes a finished application without maintaining its underlying systems."
        }
      ],
      "answer": 3,
      "explanation": "Software as a Service (SaaS) provides a complete application. Customers use its features while the provider operates the software and infrastructure.",
      "ar": "تتيح البرمجيات كخدمة SaaS استخدام تطبيق جاهز، ويتولى المزود تشغيل البرمجيات والبنية التحتية وتحديثهما."
    },
    {
      "topic": "Files and data",
      "question": "You need to transfer a simple table between two applications. The recipient asks for a plain-text file with comma-separated fields. Which format should you choose?",
      "options": [
        {
          "text": "PNG",
          "explanation": "PNG stores pixels in an image rather than editable table fields."
        },
        {
          "text": "CSV",
          "explanation": "CSV is designed for the requested text-based table exchange."
        },
        {
          "text": "PDF",
          "explanation": "PDF preserves a document’s visual layout rather than a comma-delimited table."
        },
        {
          "text": "ZIP",
          "explanation": "ZIP packages files into an archive. It does not define how table fields are separated."
        }
      ],
      "answer": 1,
      "explanation": "CSV stands for comma-separated values. Each record contains fields separated by commas, and fields containing commas can be quoted.",
      "ar": "يحفظ تنسيق CSV البيانات كحقول نصية تفصلها فواصل، ويمكن وضع الحقول التي تحتوي على فواصل بين علامتي اقتباس."
    },
    {
      "topic": "Databases",
      "question": "A product table contains 1,000 rows. Which SQL clause filters the results so only products with a price below 50 are returned?",
      "options": [
        {
          "text": "ORDER BY",
          "explanation": "Sorting by price changes the order but keeps products at every price."
        },
        {
          "text": "GROUP BY",
          "explanation": "Grouping combines rows by shared values for operations such as counting."
        },
        {
          "text": "WHERE",
          "explanation": "The condition is evaluated for each row to decide whether it appears in the result."
        },
        {
          "text": "LIMIT",
          "explanation": "A row limit caps the number of results without checking the price."
        }
      ],
      "answer": 2,
      "explanation": "The query SELECT * FROM products WHERE price < 50 returns only rows that satisfy the price condition. A price of exactly 50 is excluded.",
      "ar": "تحدد عبارة WHERE الصفوف المطابقة للشرط. الشرط price < 50 يستبعد المنتجات التي يساوي سعرها 50."
    }
  ]
}

const samples=[{id:'general-it',...mockExam}]
Object.assign(paths,{
 paper:'M5 2h10l4 4v16H5ZM14 2v5h5M9 11h6m-6 4h6m-6 4h3',
 forward:'M4 12h16m-6-6 6 6-6 6',
 calendar:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',
 notes:'M4 4h12v5M4 4v16h16v-8M8 8h4m-4 4h2m2 4 1-4 7-7 3 3-7 7Z',
 extract:'M12 3v12m-5-5 5 5 5-5M3 14v7h18v-7',
 cog:'M10 2h4l.7 2.6 2 .9 2.4-1.2 2 3.5-1.9 1.9v4.6l1.9 1.9-2 3.5-2.4-1.2-2 .9L14 22h-4l-.7-2.6-2-.9-2.4 1.2-2-3.5 1.9-1.9V9.7L2.9 7.8l2-3.5 2.4 1.2 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0'
})
Object.assign(paths,{
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
 sliders:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z'
})
