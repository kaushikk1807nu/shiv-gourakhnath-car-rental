(() => {
  const $ = (id) => document.getElementById(id);
  const numbers = window.WHATSAPP_NUMBERS || ["918950670381","919416137414"];

  const configured = () =>
    window.supabase &&
    window.SUPABASE_URL?.startsWith("https://") &&
    !window.SUPABASE_URL.includes("YOUR_") &&
    window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_ANON_KEY.includes("YOUR_");

  const db = configured()
    ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
    : null;

  let cars = [], rentals = [], editingCar = null;

  $("year").textContent = new Date().getFullYear();

  const nav = $("mainNav");

  $("menuToggle").addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    $("menuToggle").setAttribute("aria-expanded", String(open));
  });

  nav.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => nav.classList.remove("open"))
  );

  const openModal = id => {
    $(id).hidden = false;
    document.body.style.overflow = "hidden";
  };

  const closeModal = el => {
    el.closest(".modal-backdrop").hidden = true;
    document.body.style.overflow = "";
  };

  document.querySelectorAll("[data-close]").forEach(b =>
    b.addEventListener("click", () => closeModal(b))
  );

  document.querySelectorAll(".modal-backdrop").forEach(back =>
    back.addEventListener("click", e => {
      if (e.target === back) {
        back.hidden = true;
        document.body.style.overflow = "";
      }
    })
  );

  $("ownerOpen").addEventListener("click", () => {
    if (db) {
      openModal("ownerModal");
    } else {
      alert("Owner portal setup is not complete yet. Please follow the SETUP.md instructions to connect Supabase.");
    }
  });

  $("bookingForm").addEventListener("submit", e => {
    e.preventDefault();

    const from = $("pickupDate").value;
    const to = $("returnDate").value;

    if (to < from) {
      $("bookingMessage").textContent =
        "Return date must be on or after pickup date.";
      return;
    }

    const car = cars.find(c => c.id === $("bookingCar").value);

    const message =
      `Hello Shiv Gourakhnath Car Rental,%0A` +
      `I would like to request a booking.%0A` +
      `Car: ${encodeURIComponent(car?.name || $("bookingCar").value)}%0A` +
      `Name: ${encodeURIComponent($("customerName").value)}%0A` +
      `Phone: ${encodeURIComponent($("customerPhone").value)}%0A` +
      `Pickup: ${from}%0A` +
      `Return: ${to}%0A` +
      `Message: ${encodeURIComponent($("customerMessage").value)}%0A` +
      `Please confirm availability and rental details.`;

    const chooser =
      `https://wa.me/${numbers[0]}?text=${message}`;

    window.open(chooser, "_blank", "noopener");

    $("bookingMessage").textContent =
      "WhatsApp opened. Please send the message to complete your enquiry.";
  });

  function carPhotoList(c) {
    const gallery = (c.car_photos || [])
      .slice()
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map(x => x.photo_url)
      .filter(Boolean);

    if (c.photo_url) gallery.unshift(c.photo_url);

    return [...new Set(gallery)];
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  // FULL-SCREEN PHOTO GALLERY

  let galleryViewer = null;
  let galleryPhotos = [];
  let galleryIndex = 0;

  function openPhotoGallery(title, photos, startIndex = 0) {
    if (!photos || !photos.length) return;

    galleryPhotos = photos;
    galleryIndex = startIndex;

    if (!galleryViewer) {
      galleryViewer = document.createElement("div");

      galleryViewer.id = "photoViewer";

      galleryViewer.style.cssText = `
        position:fixed;
        inset:0;
        z-index:99999;
        background:rgba(0,0,0,0.96);
        display:none;
        align-items:center;
        justify-content:center;
        padding:15px;
        box-sizing:border-box;
        color:white;
      `;

      galleryViewer.innerHTML = `
        <button type="button" class="gallery-close"
          aria-label="Close gallery"
          style="position:absolute;top:15px;right:20px;
          font-size:38px;color:white;background:none;
          border:0;cursor:pointer;z-index:2;">×</button>

        <button type="button" class="gallery-prev"
          aria-label="Previous photo"
          style="position:absolute;left:12px;top:50%;
          transform:translateY(-50%);font-size:30px;
          color:white;background:rgba(255,255,255,.15);
          border:0;border-radius:50%;width:48px;height:48px;
          cursor:pointer;z-index:2;">❮</button>

        <div style="width:100%;height:100%;
          display:flex;flex-direction:column;
          align-items:center;justify-content:center;
          gap:12px;">

          <h3 class="gallery-title"
            style="margin:10px 55px;text-align:center;
            color:white;"></h3>

          <img class="gallery-image"
            alt="Car photo"
            style="max-width:100%;max-height:78vh;
            object-fit:contain;border-radius:8px;">

          <p class="gallery-counter"
            style="margin:5px;color:white;"></p>
        </div>

        <button type="button" class="gallery-next"
          aria-label="Next photo"
          style="position:absolute;right:12px;top:50%;
          transform:translateY(-50%);font-size:30px;
          color:white;background:rgba(255,255,255,.15);
          border:0;border-radius:50%;width:48px;height:48px;
          cursor:pointer;z-index:2;">❯</button>
      `;

      document.body.appendChild(galleryViewer);

      galleryViewer.querySelector(".gallery-close").onclick =
        closePhotoGallery;

      galleryViewer.querySelector(".gallery-prev").onclick = () => {
        changeGalleryPhoto(-1);
      };

      galleryViewer.querySelector(".gallery-next").onclick = () => {
        changeGalleryPhoto(1);
      };

      galleryViewer.addEventListener("click", e => {
        if (e.target === galleryViewer) closePhotoGallery();
      });
    }

    galleryViewer.querySelector(".gallery-title").textContent = title;

    galleryViewer.style.display = "flex";
    document.body.style.overflow = "hidden";

    updateGalleryPhoto();

    document.removeEventListener("keydown", galleryKeyboard);
    document.addEventListener("keydown", galleryKeyboard);
  }

  function updateGalleryPhoto() {
    if (!galleryViewer || !galleryPhotos.length) return;

    galleryViewer.querySelector(".gallery-image").src =
      galleryPhotos[galleryIndex];

    galleryViewer.querySelector(".gallery-counter").textContent =
      `${galleryIndex + 1} / ${galleryPhotos.length}`;

    const multiple = galleryPhotos.length > 1;

    galleryViewer.querySelector(".gallery-prev").hidden = !multiple;
    galleryViewer.querySelector(".gallery-next").hidden = !multiple;
  }

  function changeGalleryPhoto(direction) {
    if (galleryPhotos.length < 2) return;

    galleryIndex =
      (galleryIndex + direction + galleryPhotos.length) %
      galleryPhotos.length;

    updateGalleryPhoto();
  }

  function closePhotoGallery() {
    if (!galleryViewer) return;

    galleryViewer.style.display = "none";
    document.body.style.overflow = "";

    document.removeEventListener("keydown", galleryKeyboard);
  }

  function galleryKeyboard(e) {
    if (e.key === "Escape") {
      closePhotoGallery();
    }

    if (e.key === "ArrowRight") {
      changeGalleryPhoto(1);
    }

    if (e.key === "ArrowLeft") {
      changeGalleryPhoto(-1);
    }
  }

  // CUSTOMER CAR LISTING

  function renderCars() {
    const grid = $("carsGrid");

    if (!cars.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-car">🚘</div>
          <h3>Cars will appear here</h3>
          <p>Our team is updating the fleet. Please contact us on WhatsApp for current availability.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = cars.map(c => {
      const photos = carPhotoList(c);

      return `
        <article class="car-card">

          <div class="car-gallery">

            ${photos.length ? `
              <button type="button"
                class="car-photo gallery-open"
                data-car="${esc(c.id)}"
                data-photo="0">

                <img src="${esc(photos[0])}"
                  alt="${esc(c.name)}">

                <span style="position:absolute;bottom:10px;
                  right:10px;background:rgba(0,0,0,.65);
                  color:white;padding:6px 10px;
                  border-radius:5px;font-size:12px;">
                  View photos ⛶
                </span>
              </button>

              ${photos.length > 1 ? `
                <div class="car-thumbs">

                  ${photos.map((url, i) => `
                    <button type="button"
                      class="car-thumb ${i === 0 ? "active" : ""}"
                      data-gallery="${esc(c.id)}"
                      data-photo="${i}"
                      aria-label="View photo ${i + 1}">

                      <img src="${esc(url)}" alt="">

                    </button>
                  `).join("")}

                </div>
              ` : ""}

            ` : `
              <div class="car-photo">
                <span class="car-placeholder">🚘</span>
              </div>
            `}

          </div>

          <div class="car-info">

            <h3>${esc(c.name)}</h3>

            <p class="car-meta">
              ${Number(c.seats) || 5} Seater ·
              ${esc(c.fuel || "Fuel")} ·
              ${esc(c.transmission || "")}
            </p>

            <div class="car-bottom">

              <span class="price">
                ₹${Number(c.price_per_day).toLocaleString("en-IN")}
                <small>/ day</small>
              </span>

              <span class="availability ${c.is_available ? "" : "busy"}">
                ${c.is_available ? "Available" : "On rent"}
              </span>

            </div>

            <button class="button button-gold"
              data-book="${esc(c.id)}"
              ${c.is_available ? "" : "disabled"}>

              ${c.is_available
                ? "Request on WhatsApp →"
                : "Currently unavailable"}

            </button>

          </div>

        </article>
      `;
    }).join("");

    // Open full-screen gallery

    grid.querySelectorAll(".gallery-open, [data-gallery]")
      .forEach(b => {

        b.addEventListener("click", () => {

          const carId = b.dataset.car || b.dataset.gallery;

          const car = cars.find(c => c.id === carId);

          if (!car) return;

          const photos = carPhotoList(car);
          const index = Number(b.dataset.photo);

          openPhotoGallery(car.name, photos, index);

          const card = b.closest(".car-card");

          if (card) {
            const main = card.querySelector(".car-photo img");

            if (main) {
              main.src = photos[index];
            }

            card.querySelectorAll("[data-gallery]")
              .forEach(x => {
                x.classList.toggle("active", x === b);
              });
          }
        });
      });

    // Booking buttons

    grid.querySelectorAll("[data-book]").forEach(b => {

      b.addEventListener("click", () => {

        $("bookingCar").value = b.dataset.book;

        $("bookingTitle").textContent =
          `Request ${cars.find(c => c.id === b.dataset.book)?.name || "this car"}`;

        $("bookingMessage").textContent = "";

        $("bookingForm").reset();

        $("bookingCar").value = b.dataset.book;

        $("pickupDate").min =
          new Date().toISOString().slice(0, 10);

        $("returnDate").min = $("pickupDate").min;

        openModal("bookingModal");
      });
    });
  }

  $("pickupDate").addEventListener("change", () => {
    $("returnDate").min = $("pickupDate").value;

    if ($("returnDate").value < $("pickupDate").value) {
      $("returnDate").value = $("pickupDate").value;
    }
  });

  function showOwner(show) {
    $("ownerApp").hidden = !show;
    document.querySelector("main").hidden = show;
    document.querySelector(".site-header").hidden = show;
    document.querySelector(".site-footer").hidden = show;
    window.scrollTo(0, 0);
  }

  async function loadPublicCars() {
    if (!db) {
      renderCars();
      return;
    }

    const { data, error } = await db
      .from("cars")
      .select("id,name,price_per_day,seats,fuel,transmission,is_available,photo_url,car_photos(photo_url,sort_order)")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    cars = data || [];

    renderCars();
  }

  async function loadOwner() {
    const [cr, rr] = await Promise.all([
      db.from("cars")
        .select("*,car_photos(id,photo_url,photo_path,sort_order)")
        .order("created_at", { ascending: false }),

      db.from("rentals")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (cr.error || rr.error) {
      $("ownerNotice").textContent =
        (cr.error || rr.error).message;
      return;
    }

    cars = cr.data || [];
    rentals = rr.data || [];

    renderOwner();
  }

  function renderOwner() {
    $("totalCars").textContent = cars.length;

    $("availableCars").textContent =
      cars.filter(c => c.is_available).length;

    $("rentedCars").textContent =
      cars.filter(c => !c.is_available).length;

    $("totalRentals").textContent = rentals.length;

    $("ownerCars").innerHTML = cars.length
      ? cars.map(c => `
        <div class="owner-row">

          ${carPhotoList(c).length
            ? `<img src="${esc(carPhotoList(c)[0])}" alt="">`
            : '<span class="empty-car">🚘</span>'}

          <div class="row-main">

            <strong>${esc(c.name)}</strong>

            <small>
              ₹${Number(c.price_per_day).toLocaleString("en-IN")}/day ·
              ${c.is_available ? "Available" : "On rent / unavailable"}
            </small>

          </div>

          <div class="row-actions">

            <button class="small-button"
              data-edit-car="${c.id}">Edit</button>

            <button class="small-button"
              data-toggle-car="${c.id}">
              ${c.is_available ? "Mark rented" : "Mark available"}
            </button>

            <button class="small-button danger"
              data-delete-car="${c.id}">Delete</button>

          </div>

        </div>
      `).join("")
      : '<p class="muted">No cars added yet. Tap “Add Car” to add your first vehicle.</p>';

    $("ownerRentals").innerHTML = rentals.length
      ? rentals.map(r => `
        <div class="owner-row">

          <div class="row-main">

            <strong>
              ${esc(r.customer_name)} ·
              ${esc(cars.find(c => c.id === r.car_id)?.name || "Car")}
            </strong>

            <small>
              ${esc(r.start_date)} to ${esc(r.end_date)} ·
              ₹${Number(r.total_amount || 0).toLocaleString("en-IN")} ·
              ${esc(r.status || "Active")}
            </small>

            <small>${esc(r.customer_phone || "")}</small>

            ${r.customer_photo_path
              ? `<a class="doc-link" href="#"
                data-private-file="${esc(r.customer_photo_path)}">
                Customer photo
              </a>`
              : ""}

            ${r.agreement_path
              ? `<a class="doc-link" href="#"
                data-private-file="${esc(r.agreement_path)}">
                Agreement document
              </a>`
              : ""}

          </div>

          <div class="row-actions">
            <button class="small-button"
              data-return-rental="${r.id}">
              Mark returned
            </button>
          </div>

        </div>
      `).join("")
      : '<p class="muted">No rental records yet. Add a rental when a customer takes a car.</p>';

    $("ownerCars").querySelectorAll("[data-edit-car]")
      .forEach(b => b.onclick = () => editCar(b.dataset.editCar));

    $("ownerCars").querySelectorAll("[data-toggle-car]")
      .forEach(b => b.onclick = () => toggleCar(b.dataset.toggleCar));

    $("ownerCars").querySelectorAll("[data-delete-car]")
      .forEach(b => b.onclick = () => deleteCar(b.dataset.deleteCar));

    $("ownerRentals").querySelectorAll("[data-return-rental]")
      .forEach(b => b.onclick = () => returnRental(b.dataset.returnRental));

    $("ownerRentals").querySelectorAll("[data-private-file]")
      .forEach(b => {
        b.onclick = e => {
          e.preventDefault();
          privateFile(b.dataset.privateFile);
        };
      });
  }

  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();

    $("loginMessage").textContent = "Signing in…";

    const { error } = await db.auth.signInWithPassword({
      email: $("loginEmail").value,
      password: $("loginPassword").value
    });

    if (error) {
      $("loginMessage").textContent = error.message;
      return;
    }

    $("ownerModal").hidden = true;
    document.body.style.overflow = "";

    showOwner(true);

    await loadOwner();
  });

  $("logoutButton").onclick = async () => {
    await db.auth.signOut();
    showOwner(false);
    await loadPublicCars();
  };

  $("addCarButton").onclick = () => {
    editingCar = null;

    $("carForm").reset();
    $("carId").value = "";
    $("carModalTitle").textContent = "Add a car";
    $("carMessage").textContent = "";

    openModal("carModal");
  };

  function editCar(id) {
    const c = cars.find(x => x.id === id);

    if (!c) return;

    editingCar = c;

    $("carId").value = c.id;
    $("carName").value = c.name;
    $("carPrice").value = c.price_per_day;
    $("carSeats").value = c.seats || 5;
    $("carFuel").value = c.fuel || "Petrol";
    $("carTransmission").value = c.transmission || "Manual";
    $("carAvailable").value = String(c.is_available);
    $("carPhoto").value = "";

    $("carModalTitle").textContent = "Edit car";
    $("carMessage").textContent = "";

    openModal("carModal");
  }

  async function uploadFile(file, path, bucket) {
    if (!file) return null;

    if (file.size > 8 * 1024 * 1024) {
      throw new Error("Please choose a file smaller than 8 MB.");
    }

    const { error } = await db.storage
      .from(bucket)
      .upload(path, file, {
        upsert: true,
        contentType: file.type
      });

    if (error) throw error;

    return path;
  }

  $("carForm").onsubmit = async e => {
    e.preventDefault();

    $("carMessage").textContent = "Saving…";

    try {
      const id = $("carId").value || crypto.randomUUID();

      let photo = editingCar?.photo_path || null;

      const selected = [...$("carPhoto").files];

      let photo_url = editingCar?.photo_url || null;

      const firstStoredAsMain = selected.length > 0 && !photo;

      if (firstStoredAsMain) {
        photo = await uploadFile(
          selected[0],
          `cars/${id}/${Date.now()}-${selected[0].name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
          "car-photos"
        );

        const { data } = db.storage
          .from("car-photos")
          .getPublicUrl(photo);

        photo_url = data.publicUrl;
      }

      const record = {
        name: $("carName").value.trim(),
        price_per_day: Number($("carPrice").value),
        seats: Number($("carSeats").value) || 5,
        fuel: $("carFuel").value,
        transmission: $("carTransmission").value,
        is_available: $("carAvailable").value === "true",
        photo_path: photo,
        photo_url
      };

      const result = editingCar
        ? await db.from("cars").update(record).eq("id", id)
        : await db.from("cars").insert({ id, ...record });

      if (result.error) throw result.error;

      const existingCount = (editingCar?.car_photos || []).length;

      for (let i = 0; i < selected.length; i++) {
        const f = selected[i];

        if (i === 0 && firstStoredAsMain) continue;

        const path = await uploadFile(
          f,
          `cars/${id}/${Date.now()}-${i}-${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
          "car-photos"
        );

        const { data } = db.storage
          .from("car-photos")
          .getPublicUrl(path);

        const { error: photoError } = await db
          .from("car_photos")
          .insert({
            car_id: id,
            photo_path: path,
            photo_url: data.publicUrl,
            sort_order: existingCount + i
          });

        if (photoError) throw photoError;
      }

      $("carModal").hidden = true;
      document.body.style.overflow = "";

      $("ownerNotice").textContent = "Car saved successfully.";

      await loadOwner();
      renderCars();

    } catch (err) {
      $("carMessage").textContent = err.message;
    }
  };

  async function toggleCar(id) {
    const c = cars.find(x => x.id === id);

    const { error } = await db
      .from("cars")
      .update({ is_available: !c.is_available })
      .eq("id", id);

    if (error) {
      $("ownerNotice").textContent = error.message;
      return;
    }

    await loadOwner();
    renderCars();
  }

  async function deleteCar(id) {
    if (!confirm("Delete this car from the website? Existing rental history may still refer to it.")) {
      return;
    }

    const { error } = await db
      .from("cars")
      .delete()
      .eq("id", id);

    if (error) {
      $("ownerNotice").textContent = error.message;
      return;
    }

    await loadOwner();
    renderCars();
  }

  $("addRentalButton").onclick = () => {
    if (!cars.length) {
      $("ownerNotice").textContent =
        "Add a car before creating a rental record.";
      return;
    }

    $("rentalForm").reset();

    $("rentalCar").innerHTML = cars.map(c =>
      `<option value="${c.id}">${esc(c.name)}</option>`
    ).join("");

    $("rentalMessage").textContent = "";

    openModal("rentalModal");
  };

  $("rentalForm").onsubmit = async e => {
    e.preventDefault();

    $("rentalMessage").textContent =
      "Saving rental and documents…";

    try {
      const id = crypto.randomUUID();

      const customerFile = $("customerPhoto").files[0];
      const agreement = $("agreementFile").files[0];

      const cp = customerFile
        ? await uploadFile(
            customerFile,
            `rentals/${id}/customer-${Date.now()}-${customerFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
            "private-documents"
          )
        : null;

      const ap = agreement
        ? await uploadFile(
            agreement,
            `rentals/${id}/agreement-${Date.now()}-${agreement.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
            "private-documents"
          )
        : null;

      const row = {
        id,
        car_id: $("rentalCar").value,
        customer_name: $("rentalCustomer").value.trim(),
        customer_phone: $("rentalPhone").value,
        start_date: $("rentalFrom").value,
        end_date: $("rentalTo").value,
        total_amount: Number($("rentalAmount").value) || 0,
        customer_photo_path: cp,
        agreement_path: ap,
        notes: $("rentalNotes").value,
        status: "Active"
      };

      if (row.end_date < row.start_date) {
        throw new Error("End date must be on or after start date.");
      }

      const { error } = await db
        .from("rentals")
        .insert(row);

      if (error) throw error;

      await db.from("cars")
        .update({ is_available: false })
        .eq("id", row.car_id);

      $("rentalModal").hidden = true;
      document.body.style.overflow = "";

      $("ownerNotice").textContent = "Rental record saved.";

      await loadOwner();
      renderCars();

    } catch (err) {
      $("rentalMessage").textContent = err.message;
    }
  };

  async function returnRental(id) {
    const r = rentals.find(x => x.id === id);

    if (!r) return;

    if (!confirm("Mark this rental as returned and make the car available?")) {
      return;
    }

    const { error } = await db
      .from("rentals")
      .update({ status: "Returned" })
      .eq("id", id);

    if (error) {
      $("ownerNotice").textContent = error.message;
      return;
    }

    await db.from("cars")
      .update({ is_available: true })
      .eq("id", r.car_id);

    await loadOwner();
    renderCars();
  }

  async function privateFile(path) {
    const { data, error } = await db.storage
      .from("private-documents")
      .createSignedUrl(path, 90);

    if (error) {
      $("ownerNotice").textContent = error.message;
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener");
  }

  document.querySelectorAll(".owner-tabs button")
    .forEach(b => {
      b.onclick = () => {
        document.querySelectorAll(".owner-tabs button")
          .forEach(x => x.classList.toggle("active", x === b));

        $("carsPanel").hidden = b.dataset.tab !== "carsPanel";
        $("rentalsPanel").hidden = b.dataset.tab !== "rentalsPanel";
      };
    });

  $("addRentalButton").addEventListener("click", () => {
    $("rentalFrom").min = new Date().toISOString().slice(0, 10);
  });

  loadPublicCars();

  if (db) {
    db.auth.getSession().then(async ({ data }) => {
      if (data.session) {
        showOwner(true);
        await loadOwner();
      }
    });
  }

})();
