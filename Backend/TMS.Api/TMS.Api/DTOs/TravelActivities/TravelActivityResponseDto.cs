namespace TMS.Api.DTOs.TravelActivities;

public class TravelActivityResponseDto
{
    public int Id { get; set; }

    public int TravelRequestId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string Location { get; set; } = string.Empty;

    public DateTime StartDateTime { get; set; }

    public DateTime EndDateTime { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public int? ExpenseItemId { get; set; }
}