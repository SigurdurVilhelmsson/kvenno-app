import { InfoBox, TaughtSection, type ItemPictures, type SectionProps } from '@shared/components';

import { OFN_ITEMS, OFN_TITLE, PARTS_OF_REACTOR } from '../data/ofn';
import { ReactorPicture } from './ReactorPicture';

const PICTURES: ItemPictures = {
  stangir: () => (
    <div className="mx-auto max-w-md phone:max-w-[19rem]">
      <ReactorPicture letters />
    </div>
  ),
};

/** 5. Kjarnaofninn. */
export function OfnScreen(props: SectionProps) {
  return (
    <TaughtSection
      {...props}
      title={OFN_TITLE}
      heading="Hver hluti ofnsins hefur sitt hlutverk"
      items={OFN_ITEMS}
      pictures={PICTURES}
      words={
        <>
          <p>
            Í kjarnaofni er keðjuhvarfinu haldið jöfnu. Varminn sýður vatn, og gufan snýr hverfli
            sem knýr rafal.
          </p>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Hlutar kjarnaofns og hlutverk þeirra</caption>
            <tbody>
              {PARTS_OF_REACTOR.map(({ name, job }) => (
                <tr key={name} className="border-t border-warm-200 align-top">
                  <th scope="row" className="w-32 py-1 pr-2 font-semibold text-warm-800">
                    {name}
                  </th>
                  <td className="py-1">{job}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <InfoBox kind="watch">
            Sama vatnið er oft bæði hemilefni og kælivökvi. Hemilefnið hægir á nifteindunum en
            hemilstangirnar gleypa þær.
          </InfoBox>
          <p>Samrunaofnar eru enn á tilraunastigi.</p>
        </>
      }
      beside={
        <div className="mx-auto max-w-lg">
          <ReactorPicture />
        </div>
      }
    />
  );
}
