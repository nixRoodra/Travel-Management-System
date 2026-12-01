using AutoMapper;
using TMS.Api.DTOs.TravelActivities;
using TMS.Business.Entities;
using TMS.Business.Models.TravelActivities;

namespace TMS.Api.Mapping;

public class TravelActivityProfile : Profile
{
    public TravelActivityProfile()
    {
        CreateMap<CreateTravelActivityRequestDto, CreateTravelActivityCommand>();

        CreateMap<TravelActivity, TravelActivityResponseDto>()
            .ForMember(
                dest => dest.ExpenseItemId,
                opt => opt.MapFrom(src =>
                    src.ExpenseItem != null
                        ? src.ExpenseItem.Id
                        : (int?)null));
    }
}