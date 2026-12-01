using System.ComponentModel.DataAnnotations;

namespace TMS.Business.Entities;

public class TravelActivity
{
    public int Id { get; set; }

    [Required]
    public int TravelRequestId { get; set; }

    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    [Required]
    [MaxLength(250)]
    public string Location { get; set; } = string.Empty;

    [Required]
    public DateTime StartDateTime { get; set; }

    [Required]
    public DateTime EndDateTime { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public TravelRequest TravelRequest { get; set; } = null!;

    public ExpenseItem? ExpenseItem { get; set; }
}