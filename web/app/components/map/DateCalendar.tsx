import { useEffect, useState } from "react";

interface DateCalendarProps {
  selectedDate: string;              
  onSelect?: (date: string) => void; 
}

export function DateCalendar({ selectedDate, onSelect }: DateCalendarProps) {
  const today = new Date();
  const selected = selectedDate ? new Date(selectedDate) : null;


  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());

  
  useEffect(() => {
    if (!selected) return;
    setCurrentYear(selected.getFullYear());
    setCurrentMonth(selected.getMonth());
  }, [selectedDate]);

  const previousMonth = (e: any) => {
    e.stopPropagation();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = (e: any) => {
    e.stopPropagation();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const emitDate = (e: any, d: number) => {
    e.stopPropagation();
    const iso = `${currentYear}-${String(currentMonth + 1).padStart(
      2,
      "0"
    )}-${String(d).padStart(2, "0")}`;
    onSelect?.(iso);
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: "100%",
        background: "white",
        borderRadius: "10px",
        border: "1px solid #ddd",
        padding: "10px",
        marginTop: "10px",
      }}
    >
      
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        <button
          type="button"
          onClick={previousMonth}
          style={{
            background: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            padding: "4px 10px",
            cursor: "pointer",
          }}
        >
          ←
        </button>

        <h3 style={{ margin: 0, color: "#8A33A6", fontWeight: 700 }}>
          {new Date(currentYear, currentMonth).toLocaleDateString("fr-FR", {
            month: "long",
            year: "numeric",
          })}
        </h3>

        <button
          type="button"
          onClick={nextMonth}
          style={{
            background: "#8A33A6",
            color: "white",
            border: "none",
            borderRadius: "6px",
            padding: "4px 10px",
            cursor: "pointer",
          }}
        >
          →
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          textAlign: "center",
          marginBottom: 5,
          color: "#777",
          fontSize: "11px",
        }}
      >
        {["L", "M", "M", "J", "V", "S", "D"].map((d, index) => (
          <div key={`day-${index}`}>{d}</div>
        ))}
      </div>

    
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 4,
        }}
      >
        {(() => {
          const firstDay = new Date(currentYear, currentMonth, 1);
          const lastDay = new Date(currentYear, currentMonth + 1, 0);
          const days = [];

          let start = firstDay.getDay();
          start = start === 0 ? 6 : start - 1;

          for (let i = 0; i < start; i++) days.push(<div key={`e-${i}`} />);

          for (let d = 1; d <= lastDay.getDate(); d++) {
            const isToday =
              d === today.getDate() &&
              currentMonth === today.getMonth() &&
              currentYear === today.getFullYear();

            const isSelected =
              selected &&
              d === selected.getDate() &&
              currentMonth === selected.getMonth() &&
              currentYear === selected.getFullYear();

            days.push(
              <div
                key={d}
                onClick={(e) => emitDate(e, d)}
                style={{
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 6,
                  fontWeight: isSelected ? "bold" : "normal",
                  background: isSelected
                    ? "#8A33A6"      
                    : isToday
                    ? "#E9D7F8"      
                    : "#f3f3f3",
                  color: isSelected ? "white" : "#333",
                  cursor: "pointer",
                }}
              >
                {d}
              </div>
            );
          }

          return days;
        })()}
      </div>
    </div>
  );
}
